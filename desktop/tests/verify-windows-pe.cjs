// Confirm executable architecture from the PE file header, not the filename.
const fs=require("node:fs"),assert=require("node:assert/strict");
const [file,arch]=process.argv.slice(2),expected={x86:0x14c,x64:0x8664};
assert.ok(file&&Object.hasOwn(expected,arch),"Usage: verify-windows-pe.cjs <exe> <x86|x64>");
const bytes=fs.readFileSync(file);
assert.ok(bytes.length>=64&&bytes.toString("ascii",0,2)==="MZ","Not a DOS/PE executable");
const header=bytes.readUInt32LE(0x3c);
assert.ok(header>=64&&header+26<=bytes.length&&bytes.toString("binary",header,header+4)==="PE\0\0","Invalid PE header");
assert.equal(bytes.readUInt16LE(header+4),expected[arch],"PE machine architecture mismatch");
assert.equal(bytes.readUInt16LE(header+24),arch==="x86"?0x10b:0x20b,"PE optional header architecture mismatch");
console.log("PASS: "+arch+" PE headers verified for "+file);
