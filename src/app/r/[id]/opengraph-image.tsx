import { renderOg } from "../../../lib/og";

export const alt = "TokenTrim savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return renderOg(id);
}
