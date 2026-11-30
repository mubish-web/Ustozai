import { jsPDF } from 'jspdf';
import type {
  ContentLanguage,
  EducationLevel,
  HandoutData,
  LessonPlanData,
  PresentationData,
  PresentationStyle,
} from '../types';

function cleanPdfText(input: string): string {
  return (input || '')
    .replace(/[‘’`ʻʼ]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\u00A0-\u00FF\n]/g, ' ');
}

function createBrandedDoc(title: string, subtitle: string, metaLine: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;

  const drawHeader = () => {
    doc.setFillColor(67, 56, 202); // Indigo 700
    doc.rect(0, 0, pageWidth, 26, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text("O'qituvchi Yordamchisi", margin, 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(cleanPdfText(metaLine), margin, 18);

    const dateStr = new Date().toLocaleDateString('uz-UZ');
    doc.text(cleanPdfText(dateStr), pageWidth - margin, 11, { align: 'right' });

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    const titleLines = doc.splitTextToSize(cleanPdfText(title), contentWidth);
    doc.text(titleLines, margin, 36);

    let nextY = 36 + titleLines.length * 7;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      const subLines = doc.splitTextToSize(cleanPdfText(subtitle), contentWidth);
      doc.text(subLines, margin, nextY);
      nextY += subLines.length * 5;
    }

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.4);
    doc.line(margin, nextY + 2, pageWidth - margin, nextY + 2);
    return nextY + 9;
  };

  let y = drawHeader();

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (heading: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(67, 56, 202);
    doc.text(cleanPdfText(heading), margin, y);
    y += 2;
    doc.setDrawColor(199, 210, 254);
    doc.setLineWidth(0.5);
    doc.line(margin, y, margin + 45, y);
    y += 5;
  };

  const addParagraph = (text: string, fontSize = 10, color: [number, number, number] = [30, 41, 59]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(cleanPdfText(text), contentWidth);
    for (const line of lines) {
      ensureSpace(5.5);
      doc.text(line, margin, y);
      y += 4.8;
    }
    y += 2;
  };

  const addKeyValue = (label: string, value: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    const combined = `${cleanPdfText(label)}: ${cleanPdfText(value)}`;
    const lines = doc.splitTextToSize(combined, contentWidth);
    for (let i = 0; i < lines.length; i++) {
      ensureSpace(5.5);
      if (i > 0) doc.setFont('helvetica', 'normal');
      doc.text(lines[i], margin, y);
      y += 4.8;
    }
    y += 1.5;
  };

  const addBox = (boxTitle: string, bodyLines: string[]) => {
    const wrappedBody: string[] = [];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    for (const b of bodyLines) {
      wrappedBody.push(...doc.splitTextToSize(cleanPdfText(b), contentWidth - 8));
    }
    const boxHeight = 12 + wrappedBody.length * 4.8;
    ensureSpace(boxHeight + 4);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(cleanPdfText(boxTitle), margin + 4, y + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    let innerY = y + 12;
    for (const line of wrappedBody) {
      doc.text(line, margin + 4, innerY);
      innerY += 4.8;
    }
    y += boxHeight + 5;
  };

  const finalizeFooters = (filename: string) => {
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text("O'qituvchi Yordamchisi · Metodik material", margin, pageHeight - 8);
      doc.text(`Sahifa ${p} / ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
    }
    doc.save(filename);
  };

  return {
    doc,
    margin,
    contentWidth,
    getY: () => y,
    setY: (val: number) => {
      y = val;
    },
    ensureSpace,
    addSectionTitle,
    addParagraph,
    addKeyValue,
    addBox,
    finalizeFooters,
  };
}

export function exportLessonPlanToPdf(
  data: LessonPlanData,
  level: EducationLevel,
  language: ContentLanguage
) {
  const pdf = createBrandedDoc(
    `Dars ishlanmasi: ${data.topic}`,
    `Davomiyligi: ${data.durationMinutes} daqiqa · Maqsadlar, bosqichlar va 8 ta interaktiv metod`,
    `Dars rejasi · ${level} · ${language}`
  );

  pdf.addSectionTitle('1. Dars maqsadlari va jihozlar');
  pdf.addKeyValue("Ta'limiy maqsad", data.objectives.educational);
  pdf.addKeyValue('Tarbiyaviy maqsad', data.objectives.upbringing);
  pdf.addKeyValue('Rivojlantiruvchi maqsad', data.objectives.developmental);
  pdf.addKeyValue('Dars jihozlari', data.equipment.join(', '));

  pdf.setY(pdf.getY() + 3);
  pdf.addSectionTitle('2. Darsning texnologik bosqichlari');

  for (const st of data.stages) {
    pdf.addBox(`${st.stageName} (${st.durationMinutes} daqiqa)`, [
      `O'qituvchi faoliyati: ${st.teacherActivity}`,
      `O'quvchi faoliyati: ${st.studentActivity}`,
      `Kutilayotgan natija: ${st.expectedOutcome}`,
    ]);
  }

  pdf.addSectionTitle('3. Interaktiv pedagogik metodlar');
  pdf.addBox(
    'Insert metodi',
    data.methods.insert.textBlocks.map((b) => `[${b.symbol}] ${b.concept} - ${b.note}`)
  );
  pdf.addBox(
    `Klaster (${data.methods.klaster.centerTopic})`,
    data.methods.klaster.branches.map((br) => `${br.title}: ${br.subItems.join(', ')}`)
  );
  pdf.addBox('B-B-B jadvali', [
    `Bilaman: ${data.methods.bbb.know.join('; ')}`,
    `Bilishni xohlayman: ${data.methods.bbb.wantToKnow.join('; ')}`,
    `Bilib oldim: ${data.methods.bbb.learned.join('; ')}`,
  ]);
  pdf.addBox('Sinkveyn', [
    `1. Ot: ${data.methods.sinkveyn.noun}`,
    `2. Sifatlar: ${data.methods.sinkveyn.adjectives.join(', ')}`,
    `3. Fe'llar: ${data.methods.sinkveyn.verbs.join(', ')}`,
    `4. Ibora: ${data.methods.sinkveyn.phrase}`,
    `5. Sinonim: ${data.methods.sinkveyn.synonym}`,
  ]);
  pdf.addBox('Baliq skeleti (Fishbone)', [
    `Muammo: ${data.methods.fishbone.problem}`,
    `Sabablar: ${data.methods.fishbone.causes.join('; ')}`,
    `Dalillar: ${data.methods.fishbone.facts.join('; ')}`,
    `Xulosa: ${data.methods.fishbone.conclusion}`,
  ]);
  pdf.addBox('Aqliy hujum', [
    `Savol: ${data.methods.brainstorm.centralPrompt}`,
    ...data.methods.brainstorm.sampleIdeas.map((idea, idx) => `${idx + 1}. ${idea}`),
  ]);
  pdf.addBox('Keys-stadi', [
    `Vaziyat: ${data.methods.caseStudy.situation}`,
    `Savollar: ${data.methods.caseStudy.questions.join(' | ')}`,
    `Yechim: ${data.methods.caseStudy.expectedDecision}`,
  ]);
  pdf.addBox(`Venn diagrammasi (${data.methods.venn.leftTitle} vs ${data.methods.venn.rightTitle})`, [
    `Faqat ${data.methods.venn.leftTitle}: ${data.methods.venn.leftOnly.join(', ')}`,
    `Umumiy jihatlar: ${data.methods.venn.shared.join(', ')}`,
    `Faqat ${data.methods.venn.rightTitle}: ${data.methods.venn.rightOnly.join(', ')}`,
  ]);

  const slug = data.topic.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'dars-rejasi';
  pdf.finalizeFooters(`${slug}-dars-rejasi.pdf`);
}

export function exportHandoutToPdf(
  data: HandoutData,
  level: EducationLevel,
  language: ContentLanguage
) {
  const pdf = createBrandedDoc(
    data.summaryTitle || data.topic,
    data.introduction,
    `Konspekt va tarqatma materiallar · ${level} · ${language}`
  );

  pdf.addSectionTitle("1. O'quvchi konspekti");
  data.sections.forEach((sec, idx) => {
    pdf.addKeyValue(`${idx + 1}. ${sec.heading}`, sec.content);
    for (const kp of sec.keyPoints) {
      pdf.addParagraph(`• ${kp}`, 9.5, [71, 85, 105]);
    }
  });

  pdf.addSectionTitle("2. Asosiy atamalar lug'ati");
  for (const g of data.glossary) {
    pdf.addKeyValue(g.term, g.definition);
  }

  pdf.addSectionTitle('3. Muhim qoidalar va formulalar');
  for (const f of data.formulasAndRules) {
    pdf.addBox(f.label, [`Ifoda: ${f.expression}`, `Qo'llanilishi: ${f.usageNote}`]);
  }

  pdf.addSectionTitle('4. Tarqatma kartochkalar');
  for (const card of data.worksheetCards) {
    pdf.addBox(`Kartochka #${card.cardNumber}: ${card.title}`, [
      card.taskDescription,
      `Topshiriq: ${card.questionPrompt}`,
    ]);
  }

  const slug = data.topic.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'konspekt';
  pdf.finalizeFooters(`${slug}-tarqatma-konspekt.pdf`);
}

function getPdfSlideTheme(style: PresentationStyle): {
  bg: [number, number, number];
  title: [number, number, number];
  sub: [number, number, number];
  accent: [number, number, number];
  boxBg: [number, number, number];
  boxText: [number, number, number];
} {
  switch (style) {
    case "Qorong'u":
      return {
        bg: [15, 23, 42],
        title: [248, 250, 252],
        sub: [203, 213, 225],
        accent: [99, 102, 241],
        boxBg: [30, 41, 59],
        boxText: [226, 232, 240],
      };
    case 'Bolalar uchun yorqin':
      return {
        bg: [255, 251, 235],
        title: [15, 23, 42],
        sub: [51, 65, 85],
        accent: [2, 132, 199],
        boxBg: [224, 242, 254],
        boxText: [12, 74, 110],
      };
    case 'Zamonaviy/Kreativ':
      return {
        bg: [30, 27, 75],
        title: [255, 255, 255],
        sub: [199, 210, 254],
        accent: [56, 189, 248],
        boxBg: [49, 46, 129],
        boxText: [224, 242, 254],
      };
    case 'Akademik/Ilmiy':
      return {
        bg: [248, 250, 252],
        title: [15, 23, 42],
        sub: [71, 85, 105],
        accent: [29, 78, 216],
        boxBg: [239, 246, 255],
        boxText: [30, 58, 138],
      };
    default:
      return {
        bg: [255, 255, 255],
        title: [15, 23, 42],
        sub: [71, 85, 105],
        accent: [79, 70, 229],
        boxBg: [238, 242, 255],
        boxText: [30, 27, 75],
      };
  }
}

export function exportPresentationToPdf(
  data: PresentationData,
  level: EducationLevel,
  language: ContentLanguage
) {
  // 16:9 widescreen slide page (297mm x 167mm)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [297, 167] });
  const w = 297;
  const h = 167;
  const margin = 16;
  const theme = getPdfSlideTheme(data.style);
  const barColors: [number, number, number][] = [
    [79, 70, 229],
    [2, 132, 199],
    [5, 150, 105],
    [217, 119, 6],
    [220, 38, 38],
    [124, 58, 237],
  ];

  data.slides.forEach((s, idx) => {
    if (idx > 0) doc.addPage([297, 167], 'landscape');

    // Slide Background & Top Accent Bar
    doc.setFillColor(...theme.bg);
    doc.rect(0, 0, w, h, 'F');
    doc.setFillColor(...theme.accent);
    doc.rect(0, 0, w, 3, 'F');

    // Meta Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...theme.accent);
    doc.text(
      cleanPdfText(`Slayd ${s.slideNumber} / ${data.slides.length} · ${s.layoutTag} · ${level} (${language})`),
      margin,
      12
    );

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...theme.sub);
    doc.text(cleanPdfText(`Muallif: ${data.authorName || "O'qituvchi"}`), w - margin, 12, {
      align: 'right',
    });

    // Title & Subtitle
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(idx === 0 ? 24 : 18);
    doc.setTextColor(...theme.title);
    const titleLines = doc.splitTextToSize(cleanPdfText(s.title), w - margin * 2);
    doc.text(titleLines, margin, idx === 0 ? 34 : 23);

    const subY = (idx === 0 ? 34 : 23) + titleLines.length * (idx === 0 ? 9.5 : 7.5) + 1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(...theme.sub);
    const subLines = doc.splitTextToSize(cleanPdfText(s.subtitle), w - margin * 2);
    doc.text(subLines, margin, subY);

    const bodyStartY = subY + subLines.length * 5.2 + 5;
    const hasChart =
      s.visualType === 'chart' &&
      s.chartData &&
      s.chartData.labels?.length > 0 &&
      s.chartData.values?.length > 0;
    const hasTable =
      s.visualType === 'table' &&
      s.tableData &&
      s.tableData.headers?.length > 0 &&
      s.tableData.rows?.length > 0;

    if (hasChart && s.chartData) {
      // Left: bullets
      let by = bodyStartY;
      doc.setFontSize(10);
      doc.setTextColor(...theme.title);
      for (const b of s.bullets.slice(0, 5)) {
        const bLines = doc.splitTextToSize(cleanPdfText(`• ${b}`), 122);
        doc.text(bLines, margin, by);
        by += bLines.length * 4.8 + 2;
      }

      // Right: Vector Chart Box
      const cx = 148;
      const cy = bodyStartY - 2;
      const cw = 133;
      const ch = 80;
      doc.setFillColor(...theme.boxBg);
      doc.setDrawColor(...theme.accent);
      doc.roundedRect(cx, cy, cw, ch, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...theme.boxText);
      doc.text(cleanPdfText(`${s.chartData.title} (${s.chartData.unit})`), cx + 5, cy + 7);

      const maxVal = Math.max(1, ...s.chartData.values);
      let barY = cy + 14;
      s.chartData.labels.slice(0, 6).forEach((lbl, i) => {
        const val = s.chartData!.values[i] ?? 0;
        const barW = Math.max(4, (Math.max(0, val) / maxVal) * 70);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...theme.boxText);
        doc.text(cleanPdfText(lbl.slice(0, 18)), cx + 5, barY + 3.5);

        doc.setFillColor(...barColors[i % barColors.length]);
        doc.rect(cx + 42, barY, barW, 4.5, 'F');

        doc.setFont('helvetica', 'bold');
        doc.text(cleanPdfText(`${val}`), cx + 42 + barW + 2, barY + 3.5);
        barY += 10;
      });
    } else if (hasTable && s.tableData) {
      let ty = bodyStartY;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...theme.title);
      doc.text(cleanPdfText(s.tableData.title), margin, ty);
      ty += 4;

      const cols = s.tableData.headers.length;
      const colW = (w - margin * 2) / Math.max(1, cols);

      // Header Row
      doc.setFillColor(...theme.accent);
      doc.rect(margin, ty, w - margin * 2, 8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      s.tableData.headers.forEach((hdr, cIdx) => {
        doc.text(cleanPdfText(hdr).slice(0, 28), margin + cIdx * colW + 2.5, ty + 5.5);
      });
      ty += 8;

      // Data Rows
      s.tableData.rows.slice(0, 6).forEach((row, rIdx) => {
        doc.setFillColor(rIdx % 2 === 0 ? 255 : 241, rIdx % 2 === 0 ? 255 : 245, rIdx % 2 === 0 ? 255 : 249);
        doc.setDrawColor(203, 213, 225);
        doc.rect(margin, ty, w - margin * 2, 9, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        row.forEach((cell, cIdx) => {
          doc.text(cleanPdfText(cell).slice(0, 32), margin + cIdx * colW + 2.5, ty + 6);
        });
        ty += 9;
      });
    } else {
      // Standard bullets
      let by = bodyStartY;
      doc.setFontSize(idx === 0 ? 12 : 11);
      doc.setTextColor(...theme.title);
      for (const b of s.bullets.slice(0, 6)) {
        const bLines = doc.splitTextToSize(cleanPdfText(`• ${b}`), w - margin * 2);
        doc.text(bLines, margin, by);
        by += bLines.length * 5.5 + 3;
      }
    }

    // Highlight Callout at bottom
    const footerY = h - 24;
    doc.setFillColor(...theme.boxBg);
    doc.setDrawColor(...theme.accent);
    doc.roundedRect(margin, footerY, w - margin * 2, 13, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...theme.boxText);
    const hlLines = doc.splitTextToSize(cleanPdfText(s.highlightText), w - margin * 2 - 8);
    doc.text(hlLines.slice(0, 2), margin + 4, footerY + 5.5);
  });

  const slug = data.topic.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'taqdimot';
  doc.save(`${slug}-taqdimot.pdf`);
}

