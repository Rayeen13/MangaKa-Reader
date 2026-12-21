//! Recover the real filenames behind legacy Windows 8.3 picker aliases.
#![cfg(windows)]
use std::{
    ffi::OsString,
    io,
    os::windows::ffi::{OsStrExt, OsStringExt},
    path::{Component, Path, PathBuf, Prefix},
    ptr,
};

#[link(name = "kernel32")]
extern "system" {
    fn GetLongPathNameW(short: *const u16, long: *mut u16, capacity: u32) -> u32;
}

// The picker returns absolute paths. A verbatim prefix lets Win32 expand paths
// whose full title and chapter names exceed the legacy 260-character limit.
fn extended(path: &Path) -> PathBuf {
    if !path.is_absolute() {
        return path.to_path_buf();
    }
    match path.components().next() {
        Some(Component::Prefix(prefix)) => match prefix.kind() {
            Prefix::Disk(_) => {
                let mut result = OsString::from(r"\\?\");
                result.push(path.as_os_str());
                PathBuf::from(result)
            }
            Prefix::UNC(_, _) => {
                let mut result = OsString::from(r"\\?\UNC\");
                let rest: Vec<u16> = path.as_os_str().encode_wide().skip(2).collect();
                result.push(OsString::from_wide(&rest));
                PathBuf::from(result)
            }
            _ => path.to_path_buf(),
        },
        _ => path.to_path_buf(),
    }
}

fn looks_short(path: &Path) -> bool {
    path.components().any(|component| {
        let Component::Normal(name) = component else { return false };
        let name = name.to_string_lossy();
        let (stem, extension) = name.rsplit_once('.').unwrap_or((name.as_ref(), ""));
        let Some((prefix, digits)) = stem.rsplit_once('~') else { return false };
        stem.len() <= 8 && extension.len() <= 3 && !prefix.is_empty()
            && prefix.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
            && !digits.is_empty() && digits.bytes().all(|b| b.is_ascii_digit())
    })
}

fn long_path(path: &Path) -> io::Result<PathBuf> {
    let input: Vec<u16> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    // SAFETY: input is NUL-terminated; a NULL output with zero capacity asks
    // Win32 for the required UTF-16 buffer size, including the terminating NUL.
    let required = unsafe { GetLongPathNameW(input.as_ptr(), ptr::null_mut(), 0) };
    if required == 0 { return Err(io::Error::last_os_error()); }
    let mut output = vec![0u16; required as usize];
    loop {
        // SAFETY: the capacity passed to Win32 is exactly the writable length.
        let written = unsafe { GetLongPathNameW(input.as_ptr(), output.as_mut_ptr(), output.len() as u32) };
        if written == 0 { return Err(io::Error::last_os_error()); }
        if (written as usize) >= output.len() {
            output.resize(written as usize + 1, 0);
            continue;
        }
        return Ok(PathBuf::from(OsString::from_wide(&output[..written as usize])));
    }
}

/// Expand selected paths without following symlinks or replacing the original
/// file identity with a generated name. Fail closed on unresolved aliases.
pub fn expand_selected_path(path: &Path) -> Result<PathBuf, String> {
    let input = extended(path);
    match long_path(&input) {
        Ok(real) if !looks_short(&real) => Ok(real),
        Ok(_) => Err(format!(
            "Windows returned a short filename for {}. Choose its containing folder or use the original long filename.",
            path.display()
        )),
        Err(error) if looks_short(path) => Err(format!(
            "Cannot recover the full filename for {}: {error}. Choose its containing folder and try again.",
            path.display()
        )),
        // A normal path may be usable even when the parent cannot be listed.
        Err(_) => Ok(input),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[link(name = "kernel32")]
    extern "system" {
        fn GetShortPathNameW(long: *const u16, short: *mut u16, capacity: u32) -> u32;
    }

    #[test]
    fn detects_legacy_aliases_without_confusing_chapter_names() {
        assert!(looks_short(Path::new(r"C:\Manga\TH0CB7~1.CBZ")));
        assert!(looks_short(Path::new(r"C:\MANGA~1\Chapter 1.cbz")));
        assert!(!looks_short(Path::new(r"C:\Manga\Title 1 - Chapter 1.cbz")));
        assert!(!looks_short(Path::new(r"C:\Manga\Title ~ 1.cbz")));
    }

    #[test]
    fn expands_actual_short_path_to_full_unicode_filename() {
        let dir = tempfile::tempdir().unwrap();
        let name = "A long manga title with 日本語 3.1 - Chapter 3.1.cbz";
        let file = dir.path().join(name);
        fs::write(&file, b"fixture").unwrap();
        let expanded = expand_selected_path(&file).unwrap();
        assert_eq!(expanded.file_name(), file.file_name());
        let wide: Vec<u16> = extended(&file).as_os_str().encode_wide().chain(Some(0)).collect();
        let required = unsafe { GetShortPathNameW(wide.as_ptr(), ptr::null_mut(), 0) };
        if required == 0 {
            eprintln!("8.3 alias unavailable on this filesystem");
            return;
        }
        let mut output = vec![0u16; required as usize];
        let len = unsafe { GetShortPathNameW(wide.as_ptr(), output.as_mut_ptr(), required) };
        assert!(len > 0 && len < required);
        let short = PathBuf::from(OsString::from_wide(&output[..len as usize]));
        if short.file_name() == file.file_name() {
            eprintln!("8.3 alias generation disabled on this filesystem");
            return;
        }
        let restored = expand_selected_path(&short).unwrap();
        assert_eq!(restored.file_name(), file.file_name());
        assert_eq!(fs::read(restored).unwrap(), b"fixture");
    }
}
