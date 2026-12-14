/** An attachment share is complete only when every requested image is present. */
export function hasAllShareImages(files: File[], imageCount: number) {
  return imageCount > 0 && files.length === imageCount;
}

/** Keep the destination in the caption; some sharing apps drop a separate URL. */
export function imageSharePayload(title: string, text: string, url: string, files: File[]) {
  return { title, text: text.includes(url) ? text : `${text}\n\n${url}`, files };
}