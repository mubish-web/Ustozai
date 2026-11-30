import PptxGenJS from 'pptxgenjs';
import type { ContentLanguage, EducationLevel, PresentationData, PresentationStyle } from '../types';

function getPptTheme(style: PresentationStyle) {
  switch (style) {
    case "Qorong'u":
      return {
        bg: '0F172A',
        title: 'F8FAFC',
        sub: 'CBD5E1',
        accent: '6366F1',
        cardBg: '1E293B',
        cardText: 'E2E8F0',
      };
    case 'Bolalar uchun yorqin':
      return {
        bg: 'FFFBEB',
        title: '0F172A',
        sub: '334155',
        accent: '0284C7',
        cardBg: 'E0F2FE',
        cardText: '0C4A6E',
      };
    case 'Zamonaviy/Kreativ':
      return {
        bg: '1E1B4B',
        title: 'FFFFFF',
        sub: 'C7D2FE',
        accent: '38BDF8',
        cardBg: '312E81',
        cardText: 'E0F2FE',
      };
    case 'Akademik/Ilmiy':
      return {
        bg: 'F8FAFC',
        title: '0F172A',
        sub: '475569',
        accent: '1D4ED8',
        cardBg: 'EFF6FF',
        cardText: '1E3A8A',
      };
    default:
      return {
        bg: 'FFFFFF',
        title: '0F172A',
        sub: '475569',
        accent: '4F46E5',
        cardBg: 'EEF2FF',
        cardText: '1E1B4B',
      };
  }
}

export async function exportPresentationToPptx(
  data: PresentationData,
  level: EducationLevel,
  language: ContentLanguage
) {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = data.authorName || "O'qituvchi";
  pptx.title = data.topic;
  pptx.subject = `${data.topic} (${level} · ${language})`;

  const theme = getPptTheme(data.style);

  data.slides.forEach((s, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: theme.bg };

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: '100%',
      h: 0.1,
      fill: { color: theme.accent },
    });

    if (index === 0) {
      // Dedicated Title Slide with Author Name & Surname
      slide.addText(`${level} · ${language} · ${s.layoutTag}`, {
        x: 0.8,
        y: 1.1,
        w: 11.7,
        h: 0.4,
        fontSize: 13,
        bold: true,
        color: theme.accent,
      });

      slide.addText(s.title, {
        x: 0.8,
        y: 1.7,
        w: 11.7,
        h: 1.4,
        fontSize: 34,
        bold: true,
        color: theme.title,
      });

      slide.addText(s.subtitle, {
        x: 0.8,
        y: 3.1,
        w: 11.7,
        h: 0.8,
        fontSize: 18,
        color: theme.sub,
      });

      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.8,
        y: 4.3,
        w: 11.7,
        h: 0.9,
        fill: { color: theme.cardBg },
        line: { color: theme.accent, pt: 1 },
      });

      slide.addText(
        `Muallif: ${data.authorName || "O'qituvchi"}   |   ${s.highlightText}`,
        {
          x: 1.0,
          y: 4.45,
          w: 11.3,
          h: 0.6,
          fontSize: 14,
          bold: true,
          color: theme.cardText,
        }
      );
    } else {
      // Meta kicker
      slide.addText(`Slayd ${s.slideNumber} / ${data.slides.length} · ${s.layoutTag}`, {
        x: 0.6,
        y: 0.3,
        w: 9.0,
        h: 0.3,
        fontSize: 10,
        bold: true,
        color: theme.accent,
      });

      slide.addText(data.authorName || "O'qituvchi", {
        x: 9.6,
        y: 0.3,
        w: 3.1,
        h: 0.3,
        fontSize: 10,
        align: 'right',
        color: theme.sub,
      });

      // Slide Title & Subtitle
      slide.addText(s.title, {
        x: 0.6,
        y: 0.65,
        w: 12.1,
        h: 0.65,
        fontSize: 23,
        bold: true,
        color: theme.title,
      });

      slide.addText(s.subtitle, {
        x: 0.6,
        y: 1.3,
        w: 12.1,
        h: 0.4,
        fontSize: 13,
        color: theme.sub,
      });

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
        // Left bullets + Right native PPTX chart
        const bulletRows = s.bullets.map((b) => ({
          text: b,
          options: { bullet: true, color: theme.title, fontSize: 13, breakLine: true },
        }));
        slide.addText(bulletRows, {
          x: 0.6,
          y: 1.85,
          w: 5.5,
          h: 3.4,
          valign: 'top',
        });

        const chartType =
          s.chartData.type === 'pie'
            ? pptx.ChartType.pie
            : s.chartData.type === 'line'
            ? pptx.ChartType.line
            : pptx.ChartType.bar;

        const safeLabels = s.chartData.labels.map((lbl, i) => String(lbl || `Band ${i + 1}`));
        const safeValues: number[] = safeLabels.map((_, i) => {
          const n = Number(s.chartData?.values?.[i]);
          return Number.isFinite(n) ? Math.max(0, n) : 0;
        });
        if (!safeValues.some((v) => v !== 0) && safeValues.length > 0) {
          safeValues[0] = 1;
        }

        slide.addChart(
          chartType,
          [
            {
              name: `${s.chartData.title} (${s.chartData.unit || 'birlik'})`,
              labels: safeLabels,
              values: safeValues,
            },
          ],
          {
            x: 6.3,
            y: 1.85,
            w: 6.4,
            h: 3.6,
            showTitle: true,
            title: `${s.chartData.title}${s.chartData.unit ? ` (${s.chartData.unit})` : ''}`,
            titleColor: theme.title,
            titleFontSize: 12,
            showLegend: s.chartData.type === 'pie',
            chartColors: ['4F46E5', '0284C7', '059669', 'D97706', 'DC2626', '7C3AED'],
          }
        );
      } else if (hasTable && s.tableData) {
        // Top concise bullets + Native PPTX Table
        const bulletText = s.bullets.slice(0, 2).map((b) => `• ${b}`).join('\n');
        if (bulletText) {
          slide.addText(bulletText, {
            x: 0.6,
            y: 1.8,
            w: 12.1,
            h: 0.85,
            fontSize: 12,
            color: theme.title,
          });
        }

        const headers = s.tableData.headers;
        const tableRows: PptxGenJS.TableRow[] = [
          headers.map((h) => ({
            text: String(h || ''),
            options: {
              bold: true,
              fill: { color: theme.accent },
              color: 'FFFFFF',
              fontSize: 11,
            },
          })),
          ...s.tableData.rows.map((row, rIdx) =>
            headers.map((_, cIdx) => ({
              text: String(row?.[cIdx] ?? ''),
              options: {
                fill: { color: rIdx % 2 === 0 ? 'FFFFFF' : 'F1F5F9' },
                color: '0F172A',
                fontSize: 10.5,
              },
            }))
          ),
        ];

        slide.addTable(tableRows, {
          x: 0.6,
          y: 2.75,
          w: 12.1,
          border: { pt: 0.75, color: 'CBD5E1' },
          autoPage: false,
        });
      } else {
        // Standard scholarly bullet layout
        const bulletRows = s.bullets.map((b) => ({
          text: b,
          options: { bullet: true, color: theme.title, fontSize: 15, breakLine: true, paraSpaceAfter: 8 },
        }));
        slide.addText(bulletRows, {
          x: 0.6,
          y: 1.9,
          w: 12.1,
          h: 3.6,
          valign: 'top',
        });
      }

      // Highlight Callout Footer
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 0.6,
        y: 6.15,
        w: 12.1,
        h: 0.75,
        fill: { color: theme.cardBg },
        line: { color: theme.accent, pt: 0.75 },
      });
      slide.addText(s.highlightText, {
        x: 0.8,
        y: 6.23,
        w: 11.7,
        h: 0.6,
        fontSize: 12,
        bold: true,
        color: theme.cardText,
      });
    }

    if (s.speakerNotes) {
      slide.addNotes(s.speakerNotes);
    }
  });

  const slug = data.topic.toLowerCase().replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'taqdimot';
  await pptx.writeFile({ fileName: `${slug}-taqdimot.pptx` });
}
