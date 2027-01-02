// "Same file, new name?": two fingerprints mirror each other only when the files are the same.
import { HASHES } from './content';

const prints = document.getElementById('prints')!;
const bars = [...prints.querySelectorAll<HTMLElement>('.bars i')];

document.getElementById('same')!.addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  const hash = HASHES[input.value];
  const same = hash === HASHES.sunset;
  bars.forEach((bar, i) => bar.style.setProperty('--a', String(parseInt(hash[i], 16) + 1)));
  prints.classList.toggle('is-new', !same);
  document.getElementById('print-name')!.textContent = input.parentElement!.textContent!.trim();
  document.getElementById('verdict')!.textContent = same ? 'Already in your Drive. Use it?' : 'Not in your Drive yet. Uploading it.';
});
