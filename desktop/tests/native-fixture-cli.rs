// A synthetic downloader executable for Windows smoke tests; no HTTP requests.
use std::{env, fs, path::PathBuf};
fn main() {
    let a: Vec<String> = env::args().skip(1).collect();
    if a.first().map(String::as_str) == Some("list") {
        println!("{}", r#"{"title":"MangaKa QA Fixture","grabber":"Test fixture","chapters":[{"number":"1","language":"en","group":"QA","groups":["QA"],"volume":"1"},{"number":"2.1","language":"en","group":"QA","groups":["QA"],"volume":"1"},{"number":"3","language":"ja","group":"QA","groups":["QA"],"volume":"2"},{"number":"4","language":"en","locked":true}],"languages":{"values":["en","ja"],"all":true}}"#);
    } else {
        let i = a.iter().position(|s| s == "--output-dir").expect("output dir");
        let dest = PathBuf::from(&a[i+1]);
        fs::copy(env::var_os("MANGAKA_TEST_CBZ").expect("fixture archive"), dest.join("Fixture.cbz")).expect("copy fixture");
    }
}
