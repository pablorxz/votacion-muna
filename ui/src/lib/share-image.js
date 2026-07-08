import { firstName, getProposalTitle, ordinal } from "./format.js";

const SHARE_IMAGE_MIME_TYPE = "image/jpeg";
const SHARE_IMAGE_QUALITY = 0.88;

export async function generateShareImage({ name, favorites, selectedPositions }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;

  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#201C18";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  try {
    await Promise.all([
      document.fonts.load("700 64px Fredoka"),
      document.fonts.load('700 40px "Plus Jakarta Sans"'),
      document.fonts.load('600 34px "Plus Jakarta Sans"'),
    ]);
  } catch {
    // Browser font loading can fail offline; canvas still renders with fallbacks.
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#FFF8EE";
  ctx.font = "700 44px Fredoka";
  ctx.fillText("#nuestro", 64, 250);
  ctx.fillStyle = "#E14421";
  ctx.fillText("MuNa", 250, 250);

  const images = await Promise.all(favorites.map((proposal) => loadImage(proposal?.coverImage?.url || proposal?.images?.[0]?.url)));
  const cardWidth = canvas.width - 128;
  const cardHeight = favorites.length > 1 ? 520 : 780;
  let y = 310;

  favorites.forEach((proposal, index) => {
    roundedRect(ctx, 64, y, cardWidth, cardHeight, 34);
    ctx.save();
    ctx.clip();
    if (images[index]) {
      drawCover(ctx, images[index], 64, y, cardWidth, cardHeight);
    } else {
      ctx.fillStyle = "#4A4239";
      ctx.fillRect(64, y, cardWidth, cardHeight);
      ctx.fillStyle = "#FFC93C";
      ctx.font = "700 160px Fredoka";
      ctx.textAlign = "center";
      ctx.fillText(getProposalTitle(proposal).charAt(0).toUpperCase(), canvas.width / 2, y + cardHeight / 2 + 56);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = "rgba(32, 28, 24, 0.76)";
    ctx.fillRect(64, y + cardHeight - 132, cardWidth, 132);
    ctx.restore();

    ctx.lineWidth = 5;
    ctx.strokeStyle = "#FBF3E7";
    roundedRect(ctx, 64, y, cardWidth, cardHeight, 34);
    ctx.stroke();

    ctx.fillStyle = "#FFF8EE";
    ctx.font = "700 42px Fredoka";
    fitText(ctx, getProposalTitle(proposal), 96, y + cardHeight - 78, cardWidth - 64);
    ctx.fillStyle = "rgba(255, 248, 238, 0.82)";
    ctx.font = '600 28px "Plus Jakarta Sans"';
    fitText(ctx, proposal.team || "", 96, y + cardHeight - 36, cardWidth - 64);

    y += cardHeight + 30;
  });

  y += 78;
  ctx.fillStyle = "#FFF8EE";
  ctx.textAlign = "center";
  ctx.font = "700 64px Fredoka";
  const publicName = firstName(name);
  wrapCentered(ctx, publicName ? `El MuNa de ${publicName}` : "Ya voté por el MuNa que quiero", canvas.width / 2, y, canvas.width - 160, 74);
  y += 80;

  const positions = selectedPositions
    .map((position) => position.resultPosition)
    .filter(Boolean)
    .sort((a, b) => a - b);
  const positionText =
    positions.length >= 2
      ? `Mis favoritos están en ${ordinal(positions[0])} y ${ordinal(positions[1])} lugar.`
      : "Mis favoritos ya están compitiendo.";

  ctx.fillStyle = "rgba(255, 248, 238, 0.86)";
  ctx.font = '500 36px "Plus Jakarta Sans"';
  wrapCentered(ctx, positionText, canvas.width / 2, y, canvas.width - 220, 48);

  y += 60;
  roundedRect(ctx, 240, y, 600, 150, 75);
  ctx.fillStyle = "#E14421";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#FFF8EE";
  ctx.stroke();
  ctx.fillStyle = "#FFF8EE";
  ctx.font = '600 27px "Plus Jakarta Sans"';
  ctx.fillText("Vota por tu favorito en", canvas.width / 2, y + 62);
  ctx.font = '800 40px "Plus Jakarta Sans"';
  ctx.fillText("nuestromuna.com", canvas.width / 2, y + 106);

  return {
    dataUrl: canvas.toDataURL(SHARE_IMAGE_MIME_TYPE, SHARE_IMAGE_QUALITY),
    blob: await new Promise((resolve) => canvas.toBlob(resolve, SHARE_IMAGE_MIME_TYPE, SHARE_IMAGE_QUALITY)),
    filename: "nuestro-muna.jpg",
    mimeType: SHARE_IMAGE_MIME_TYPE,
  };
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawCover(ctx, image, x, y, width, height) {
  const imageRatio = image.width / image.height;
  const boxRatio = width / height;
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;

  if (imageRatio > boxRatio) {
    sw = image.height * boxRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / boxRatio;
    sy = (image.height - sh) / 2;
  }

  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function fitText(ctx, text, x, y, maxWidth) {
  const value = String(text || "");
  if (ctx.measureText(value).width <= maxWidth) {
    ctx.fillText(value, x, y);
    return;
  }
  let truncated = value;
  while (truncated.length > 4 && ctx.measureText(`${truncated}...`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  ctx.fillText(`${truncated}...`, x, y);
}

function wrapCentered(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  lines.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
}
