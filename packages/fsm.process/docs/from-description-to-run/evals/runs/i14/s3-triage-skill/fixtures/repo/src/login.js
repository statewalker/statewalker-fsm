// Login form: the button is enabled only once both fields are filled (docs/adr/0002-login-button.md).
function buttonState(email, password) {
  return email && password ? "enabled" : "disabled";
}
module.exports = { buttonState };
if (require.main === module) console.log(`button: ${buttonState(process.argv[2] ?? "", process.argv[3] ?? "")}`);
