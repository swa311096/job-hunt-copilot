/**
 * Extract plain text + bullets from a PDF or DOCX buffer.
 * Returns { text, bullets } where bullets is each line starting with
 * common bullet markers (•, -, *, or a verb-first line inside an experience section).
 */
export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; bullets: string[] }> {
  let text = ''

  if (mimeType === 'application/pdf') {
    const pdfParse = (await import('pdf-parse')).default
    const data = await pdfParse(buffer)
    text = data.text
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    text = result.value
  } else {
    throw new Error(`Unsupported file type: ${mimeType}`)
  }

  const bullets = extractBullets(text)
  return { text, bullets }
}

function extractBullets(text: string): string[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  const bulletMarkers = /^[•\-\*\u2022\u2023\u25E6\u2043\u2219]/

  return lines.filter((line) => {
    if (bulletMarkers.test(line)) return true
    // Also capture lines that look like achievement bullets (start with past-tense verb, 20-200 chars)
    if (line.length > 20 && line.length < 250 && /^[A-Z][a-z]+(ed|d)\s/.test(line)) return true
    return false
  })
}
