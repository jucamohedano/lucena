import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Lucena — Galletas artesanas hechas a mano";

export default async function OgImage() {
  const prata = await readFile(
    join(process.cwd(), "src", "assets", "prata-regular.ttf"),
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fbfaf7",
          color: "#221d18",
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 12, color: "#96682e" }}>
          OBRADOR ARTESANO
        </div>
        <div style={{ marginTop: 16, fontSize: 140, fontFamily: "Prata" }}>
          Lucena
        </div>
        <div style={{ marginTop: 24, width: 140, height: 6, backgroundColor: "#42503c" }} />
        <div style={{ marginTop: 24, fontSize: 36, color: "#221d18" }}>
          Las mejores galletas del mundo se hacen a mano.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: "Prata", data: prata, style: "normal", weight: 400 }],
    },
  );
}
