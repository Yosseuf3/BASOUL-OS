import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// Share image for /welcome. The BASOUL logo is the approved primary asset
// from brand/basoul/assets/primary-logo/, embedded byte-for-byte: it is
// never redrawn, recolored, cropped, or replaced by the written name.
// Only the dark landing background and one English tagline sit around it
// (Arabic text is avoided here because the OG renderer has no Arabic font,
// and broken shaping would misrepresent the brand).
export const runtime = "nodejs";
export const alt = "BASOUL OS — your organization's workspace";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LOGO_PATH = path.join(
  process.cwd(),
  "brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png",
);
// Master asset is 713x222; keep the exact aspect ratio at display size.
const LOGO_WIDTH = 840;
const LOGO_HEIGHT = Math.round((LOGO_WIDTH * 222) / 713);

export default async function OpenGraphImage() {
  const logo = await readFile(LOGO_PATH);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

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
          background:
            "radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.35), transparent 55%), linear-gradient(180deg, #0b1020 0%, #080d1a 100%)",
          fontFamily: "sans-serif",
        }}
      >
        <img
          src={logoSrc}
          width={LOGO_WIDTH}
          height={LOGO_HEIGHT}
          alt="BASOUL"
        />
        <div
          style={{
            marginTop: 44,
            fontSize: 40,
            fontWeight: 700,
            color: "#dbe7f5",
            letterSpacing: 0.5,
          }}
        >
          Your organization&apos;s workspace
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 27,
            fontWeight: 600,
            color: "#8fd4fa",
          }}
        >
          Projects · Tasks · Files · Knowledge — now in closed testing
        </div>
      </div>
    ),
    size,
  );
}
