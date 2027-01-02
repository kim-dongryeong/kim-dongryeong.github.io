const root = document.documentElement;
const button = document.getElementById('theme') as HTMLButtonElement;
const label = () => (button.textContent = root.dataset.theme === 'dark' ? 'Light' : 'Dark');
button.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; label(); dispatchEvent(new Event('note-theme')); });
label();
button.hidden = false;
