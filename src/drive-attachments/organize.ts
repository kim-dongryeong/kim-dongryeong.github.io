// "Uploads sort themselves": the same three files, sorted the way the plugin sorts them.
const FILES = [
  { name: 'boat-ride.mp4', type: 'MP4' },
  { name: 'last-evening.jpg', type: 'JPG' },
  { name: 'trail-map.pdf', type: 'PDF' },
];
const list = document.getElementById('folders')!;
const folder = document.getElementById('note-folder') as HTMLSelectElement;
const status = document.getElementById('note-status') as HTMLSelectElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const leaves = new Map(FILES.map((f) => {
  const li = document.createElement('li');
  li.className = 'leaf';
  li.textContent = f.name;
  return [f.name, li] as const;
}));

function draw(): void {
  const sort = document.querySelector<HTMLInputElement>('input[name="sort"]:checked')!.value;
  const options = (select: HTMLSelectElement) => [...select.options].map((o) => o.text);
  const names = sort === 'folder' ? options(folder) : sort === 'status' ? options(status) : ['JPG', 'MP4', 'PDF'];
  const home = (type: string) => (sort === 'folder' ? folder.value : sort === 'status' ? status.value : type);
  folder.disabled = sort !== 'folder';
  status.disabled = sort !== 'status';

  const before = new Map([...leaves].map(([name, el]) => [name, el.isConnected ? el.getBoundingClientRect() : null]));
  list.replaceChildren(...names.map((name) => {
    const li = document.createElement('li');
    li.className = 'folder';
    const p = document.createElement('p');
    p.className = 'folder-name';
    p.textContent = name;
    const ul = document.createElement('ul');
    ul.append(...FILES.filter((f) => home(f.type) === name).map((f) => leaves.get(f.name)!));
    li.classList.toggle('is-empty', !ul.childElementCount);
    li.append(p, ul);
    return li;
  }));
  if (calm) return;
  let i = 0;
  for (const [name, el] of leaves) {
    const from = before.get(name);
    const to = el.getBoundingClientRect();
    if (from && (from.x !== to.x || from.y !== to.y)) {
      el.animate([{ translate: `${from.x - to.x}px ${from.y - to.y}px` }, { translate: '0 0' }], { duration: 480, delay: 45 * i++, easing: 'cubic-bezier(.3,0,.1,1)', fill: 'backwards' });
    }
  }
}

document.getElementById('organize')!.addEventListener('change', draw);
draw();
