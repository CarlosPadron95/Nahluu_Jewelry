// Cómo pide la web cada foto a su tamaño justo.
//
// Next.js llama a esta función por cada <Image> y por cada tamaño de pantalla.
// - Fotos de Cloudinary: le pedimos a Cloudinary la foto ya recortada al ancho
//   necesario, en el mejor formato para el navegador (f_auto) y con buena
//   compresión (q_auto). Pesa mucho menos y carga antes.
// - Cualquier otra foto (en local, las de backend/media): se usa tal cual.
"use client";

type LoaderParams = {
  src: string;
  width: number;
  quality?: number;
};

const CLOUDINARY_UPLOAD_PATH = "/image/upload/";

export default function imageLoader({ src, width, quality }: LoaderParams): string {
  if (!src.includes("res.cloudinary.com") || !src.includes(CLOUDINARY_UPLOAD_PATH)) {
    return src;
  }
  const options = ["f_auto", quality ? `q_${quality}` : "q_auto", `w_${width}`, "c_limit"];
  return src.replace(CLOUDINARY_UPLOAD_PATH, `${CLOUDINARY_UPLOAD_PATH}${options.join(",")}/`);
}
