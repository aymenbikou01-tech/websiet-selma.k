const passwordEyeIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/></svg>';
const passwordEyeOffIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.4 15.4 0 0 1-3.4 4.1"/><path d="M6.6 6.6C3.7 8.3 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4.5-1.1"/></svg>';

window.enhancePasswordInputs = function (root = document) {
  const inputs = root instanceof HTMLInputElement
    ? [root]
    : root.querySelectorAll('input[type="password"]');

  inputs.forEach((input) => {
    if (input.dataset.passwordToggle) return;
    const label = input.closest("label");
    const target = label || input;
    const wrapper = document.createElement("div");
    wrapper.className = "password-input-wrap";
    target.parentNode.insertBefore(wrapper, target);
    wrapper.append(target);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "password-toggle";
    toggle.setAttribute("aria-label", "Show password");
    toggle.setAttribute("aria-pressed", "false");
    toggle.title = "Show password";
    toggle.innerHTML = passwordEyeIcon;
    wrapper.append(toggle);
    input.dataset.passwordToggle = "true";
  });
};

window.enhancePasswordInputs();

document.addEventListener("click", (event) => {
  const toggle = event.target.closest(".password-toggle");
  if (!toggle) return;
  const input = toggle.parentElement.querySelector("input");
  if (!input) return;

  const showPassword = input.type === "password";
  input.type = showPassword ? "text" : "password";
  toggle.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
  toggle.setAttribute("aria-pressed", String(showPassword));
  toggle.title = showPassword ? "Hide password" : "Show password";
  toggle.innerHTML = showPassword ? passwordEyeOffIcon : passwordEyeIcon;
});
