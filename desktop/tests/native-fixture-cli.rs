// Synthetic CLI implementing the downloader's argument/output contract.
// Uses actual HTTP requests only to the isolated fixture server.
use std::{env, process::Command, path::PathBuf};
fn main() {
    let a: Vec<String> = env::args().skip(1).collect();
    let origin = env::var("MANGAKA_QA_ORIGIN").expect("fixture origin");
    assert!(origin.starts_with("http://127.0.0.1:"));
    let series = format!("{origin}/qa-fixture/title/mangaka-qa");
    assert!(a.iter().any(|s|s==&series),"incorrect series URL {a:?}");
    let mut curl = Command::new("curl.exe");
    curl.args(["--fail","--silent","--show-error","--max-time","20","--noproxy","*"]);
    if a.first().map(String::as_str) == Some("list") {
        let status=curl.arg(format!("{series}/list.json")).status().expect("HTTP listing");
        assert!(status.success());
    } else {
        let i = a.iter().position(|s| s == "--output-dir").expect("output dir");
        let dest = PathBuf::from(&a[i+1]);
        let number=a.last().expect("chapter");
        assert!(["1","2.1","3","5"].contains(&number.as_str()));
        let status=curl.arg(format!("{series}/chapter/{number}.cbz")).arg("--output").arg(dest.join("Fixture.cbz")).status().expect("HTTP archive");
        assert!(status.success());
    }
}
