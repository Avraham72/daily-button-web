// The PNG icons, from the phone app's icon (Daily Button/app/assets/icon.png: the gold ring with א-ת on black).
// The drawing sits in the middle of a full black square, so the same picture also works as the maskable icon.
import path from "node:path";
import sharp from "sharp";

const src = path.join(process.env.DAILY_BUTTON || "../Daily Button", "app", "assets", "icon.png");
for (const [file, size] of [["icon-192.png", 192], ["icon-512.png", 512], ["icon-maskable-512.png", 512], ["apple-touch-icon.png", 180], ["favicon.png", 64]]) {
  await sharp(src).resize(size, size).flatten({ background: "#0b0b0d" }).png().toFile("public/" + file);
  console.log("wrote public/" + file);
}
