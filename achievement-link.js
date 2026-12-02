"use strict";

// The recipient opens a snapshot in itty.bitty's fragment-based viewer.
// The portrait atlas is pinned to the game's public original release.
function achievementShareUrl(profile, fields, apronThumbnail) {
  const portrait = Object.keys(portraits).indexOf(profile.portrait);
  const portraitUrl = "https://raw.githubusercontent.com/kuriapk/LEVEL-UP/b71c0f7d25f5cb0f85130a1d3188b10c9e95cfeb/assets/characters-full.png";
  const card = document.createElement("article");
  function add(tag, text, parent = card) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  add("strong", "LEVEL UP");
  add("h1", "Мои достижения");
  const name = fields.find(field => field.kind === "name");
  if (name) add("p", name.value);
  const image = add("div", "");
  image.className = "portrait";
  if (apronThumbnail) {
    image.style.backgroundImage = `url("${apronThumbnail}")`;
    image.style.backgroundPosition = "center";
    image.style.backgroundSize = "cover";
  }
  image.setAttribute("role", "img");
  image.setAttribute("aria-label", portraits[profile.portrait] + (apronThumbnail ? ", в поварском фартуке" : ""));
  const stats = add("dl", "");
  for (const field of fields) {
    if (field.kind === "stat") {
      add("dt", field.label, stats);
      add("dd", field.value, stats);
    } else if (field.kind === "badge") {
      add("p", "✓ " + field.label).className = "badge";
    }
  }
  const styles = `
    body{margin:0;padding:5vw;background:#192d21;color:#fff8e8;font:1rem/1.4 system-ui}
    article{display:flow-root;max-width:30rem;margin:auto;padding:1.4rem;background:#294635;border-radius:1rem;overflow-wrap:anywhere}
    strong,.badge{color:#e1e9ab}h1{font: bold 2.2rem Georgia;margin:.4rem 0}
    .portrait{float:right;width:30%;aspect-ratio:2/3;margin-left:.6rem;background:#dfcaaa url(${portraitUrl}) ${portrait % 3 * 50}% ${Math.floor(portrait / 3) * 100}%/300% 200%;border-radius:.6rem}
    dd{font-size:1.4rem;font-weight:bold;margin:0 0 .4rem}.badge{clear:both}
  `.trim().replace(/\n\s*/g, "");
  const html = `<!doctype html><html lang="ru"><meta charset=utf-8><meta name=viewport content="width=device-width"><meta name=referrer content=no-referrer><style>${styles}</style>${card.outerHTML}`;
  return snapshotHtmlUrl(html, "Level_Up");
}

function snapshotHtmlUrl(html, title) {
  const bytes = new TextEncoder().encode(html);
  const data = btoa(String.fromCharCode(...bytes));
  return `https://itty.bitty.site/v1/#${title}/data:text/html;charset=utf-8;base64,${data}`;
}
