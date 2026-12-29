export const config = { path: "/drive" };
export default async () => {
  const { GDRIVE_API_KEY: key, GDRIVE_FOLDER_ID: folder } = process.env;
  if (!key || !folder) return Response.json({ files: [] });
  const q = new URLSearchParams({ key, q: `'${folder}' in parents and trashed=false`, orderBy: "createdTime desc", pageSize: "1000", fields: "files(id,name,mimeType,createdTime)" });
  const r = await fetch("https://www.googleapis.com/drive/v3/files?" + q);
  if (!r.ok) return Response.json({ error: "Drive inaccessible" }, { status: 502 });
  const { files } = await r.json();
  return Response.json({ files: files.filter(f => /^(image|video)\//.test(f.mimeType)) }, { headers: { "cache-control": "public, max-age=60" } });
};
