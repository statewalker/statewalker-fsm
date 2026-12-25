// Product search over the catalogue.
const catalogue = ["Red shoe", "Blue shirt", "Red shoe", "Green hat"];
function search(term) {
  return catalogue.filter((p) => p.toLowerCase().includes(term.toLowerCase()));
}
module.exports = { search };
if (require.main === module) console.log(search(process.argv[2] ?? "").join("\n"));
