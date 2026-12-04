/* Client-side export helpers (PDF via jsPDF, file download). */
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { AnalysisResult, ReportResponse } from "@/types";
import { formatDateTime } from "./format";

const GREEN: [number, number, number] = [20, 108, 67];

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function header(doc: jsPDF, title: string, subtitle: string) {
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text("DengueShield BD", 12, 11);
  doc.setFontSize(10);
  doc.text(title, 12, 19);
  doc.setTextColor(180, 83, 9);
  doc.setFontSize(9);
  doc.text("DEMO DATA - simulated results, not real surveillance or ML output", 12, 33);
  doc.setTextColor(90, 90, 90);
  doc.text(subtitle, 12, 39);
  doc.setTextColor(20, 20, 20);
}

export function reportToPdf(report: ReportResponse) {
  const doc = new jsPDF({ orientation: report.columns.length > 7 ? "landscape" : "portrait" });
  header(doc, report.title, `Generated ${formatDateTime(report.generated_at)} | Period ${report.filters.start} to ${report.filters.end}`);
  doc.setFontSize(10);
  doc.text(report.summary.map((s) => `${s.label}: ${s.value}`).join("   |   "), 12, 47);
  autoTable(doc, {
    startY: 52,
    head: [report.columns.map((c) => c.label)],
    body: report.rows.slice(0, 500).map((r) => report.columns.map((c) => { const v = r[c.key]; return typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v) ? formatDateTime(v) : String(v ?? ""); })),
    styles: { fontSize: 7.5, cellPadding: 1.5 },
    headStyles: { fillColor: GREEN },
    alternateRowStyles: { fillColor: [244, 248, 246] },
  });
  doc.save(`dengueshield-${report.type}.pdf`);
}

async function loadImage(url: string): Promise<{ data: string; w: number; h: number } | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 900 / img.naturalWidth);
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { data: canvas.toDataURL("image/jpeg", 0.85), w: canvas.width, h: canvas.height };
  } catch {
    return null;
  }
}

export async function analysisToPdf(result: AnalysisResult, imageUrl: string) {
  const doc = new jsPDF();
  header(doc, "AI Image Analysis Report", `${result.id} | ${formatDateTime(result.created_at)} | ${result.filename}`);
  let y = 46;
  const img = await loadImage(imageUrl);
  if (img) {
    const w = 70;
    const h = (img.h / img.w) * w;
    doc.addImage(img.data, "JPEG", 12, y, w, Math.min(h, 80));
  }
  const x = img ? 88 : 12;
  doc.setFontSize(11);
  doc.text(`Analysis type: ${result.analysis_type}`, x, y + 4);
  doc.text(`Classification: ${result.breeding_site_classification}`, x, y + 11, { maxWidth: 110 });
  doc.text(`Placeholder risk: ${result.risk.score}/100 (${result.risk.level})`, x, y + 24);
  if (result.larvae) doc.text(`Larvae: ${result.larvae.detected ? `${result.larvae.count} detected` : "not detected"} (${Math.round(result.larvae.confidence * 100)}%)`, x, y + 31);
  if (result.species) doc.text(`Species: ${result.species.top.name} (${Math.round(result.species.confidence * 100)}%)`, x, y + 38);
  if (result.location_name) doc.text(`Location: ${result.location_name}`, x, y + 45);
  y += 88;
  if (result.objects?.length) {
    autoTable(doc, {
      startY: y,
      head: [["Object", "Confidence", "Standing water", "Larvae", "Suitability", "Action"]],
      body: result.objects.map((o) => [o.label, `${Math.round(o.confidence * 100)}%`, o.standing_water ? "Yes" : "No", o.larvae_detected ? "Yes" : "No", o.suitability, o.recommended_action]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: GREEN },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }
  autoTable(doc, {
    startY: y,
    head: [["Risk factor", "Points", "Explanation"]],
    body: result.risk.factors.map((f) => [f.label, `${f.points} / ${f.weight}`, f.explanation]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: GREEN },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  doc.setFontSize(11);
  doc.text("Recommended actions", 12, y);
  doc.setFontSize(9);
  result.recommendations.forEach((r, i) => doc.text(`• ${r}`, 14, y + 6 + i * 6, { maxWidth: 180 }));
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(result.engine.note, 12, 287, { maxWidth: 185 });
  doc.save(`dengueshield-analysis-${result.id}.pdf`);
}
