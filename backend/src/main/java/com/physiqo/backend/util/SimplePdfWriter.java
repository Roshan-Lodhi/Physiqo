package com.physiqo.backend.util;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Zero-dependency PDF 1.4 writer generating readable multi-page reports. */
public class SimplePdfWriter {

    private static final float PAGE_WIDTH = 595f;
    private static final float PAGE_HEIGHT = 842f;
    private static final float MARGIN_LEFT = 42f;
    private static final float TOP_Y = 795f;
    private static final float BOTTOM_Y = 48f;

    public static class PdfLine {
        public final String text;
        public final int fontSize;
        public final boolean bold;

        public PdfLine(String text, int fontSize, boolean bold) {
            this.text = text == null ? "" : text;
            this.fontSize = fontSize;
            this.bold = bold;
        }
    }

    private final List<PdfLine> lines = new ArrayList<>();

    public void addTitle(String text) {
        lines.add(new PdfLine(text, 16, true));
        addBlank();
    }

    public void addSection(String text) {
        addBlank();
        lines.add(new PdfLine(text, 12, true));
    }

    public void addLine(String text) {
        for (String wrapped : wrapText(sanitizeAscii(text), 88)) {
            lines.add(new PdfLine(wrapped, 9, false));
        }
    }

    public void addBlank() {
        lines.add(new PdfLine("", 8, false));
    }

    public byte[] build() {
        List<StringBuilder> pageStreams = new ArrayList<>();
        StringBuilder currentStream = new StringBuilder();
        float y = TOP_Y;

        for (PdfLine line : lines) {
            float step = line.text.isEmpty() ? 10f : (line.fontSize + 5f);
            if (y - step < BOTTOM_Y) {
                pageStreams.add(currentStream);
                currentStream = new StringBuilder();
                y = TOP_Y;
            }
            if (!line.text.isEmpty()) {
                String fontRef = line.bold ? "/F2" : "/F1";
                currentStream.append("BT ")
                        .append(fontRef).append(" ").append(line.fontSize).append(" Tf ")
                        .append(MARGIN_LEFT).append(" ").append(y).append(" Td ")
                        .append("(").append(escapePdfString(sanitizeAscii(line.text))).append(") Tj ET\n");
            }
            y -= step;
        }
        if (currentStream.length() > 0 || pageStreams.isEmpty()) {
            pageStreams.add(currentStream);
        }

        // Objects:
        // 1: Catalog, 2: Pages, 3: F1 Helvetica, 4: F2 Helvetica-Bold
        // For each page i: (5 + 2*i) = Page object, (6 + 2*i) = Content stream
        int pageCount = pageStreams.size();
        int totalObjects = 4 + (pageCount * 2);
        List<byte[]> objects = new ArrayList<>(totalObjects);

        StringBuilder kids = new StringBuilder();
        for (int i = 0; i < pageCount; i++) {
            int pageObjNum = 5 + (i * 2);
            kids.append(pageObjNum).append(" 0 R ");
        }

        objects.add("<< /Type /Catalog /Pages 2 0 R >>".getBytes(StandardCharsets.US_ASCII));
        objects.add(("<< /Type /Pages /Kids [ " + kids + "] /Count " + pageCount + " >>").getBytes(StandardCharsets.US_ASCII));
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>".getBytes(StandardCharsets.US_ASCII));
        objects.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>".getBytes(StandardCharsets.US_ASCII));

        for (int i = 0; i < pageCount; i++) {
            int contentObjNum = 6 + (i * 2);
            byte[] streamBytes = pageStreams.get(i).toString().getBytes(StandardCharsets.US_ASCII);
            String pageDict = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "
                    + (int) PAGE_WIDTH + " " + (int) PAGE_HEIGHT
                    + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "
                    + contentObjNum + " 0 R >>";
            objects.add(pageDict.getBytes(StandardCharsets.US_ASCII));

            String contentHeader = "<< /Length " + streamBytes.length + " >>\nstream\n";
            ByteArrayOutputStream contentObj = new ByteArrayOutputStream();
            contentObj.writeBytes(contentHeader.getBytes(StandardCharsets.US_ASCII));
            contentObj.writeBytes(streamBytes);
            contentObj.writeBytes("endstream".getBytes(StandardCharsets.US_ASCII));
            objects.add(contentObj.toByteArray());
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        out.writeBytes("%PDF-1.4\n".getBytes(StandardCharsets.US_ASCII));
        List<Integer> offsets = new ArrayList<>();
        for (int i = 0; i < objects.size(); i++) {
            offsets.add(out.size());
            out.writeBytes(((i + 1) + " 0 obj\n").getBytes(StandardCharsets.US_ASCII));
            out.writeBytes(objects.get(i));
            out.writeBytes("\nendobj\n".getBytes(StandardCharsets.US_ASCII));
        }

        int xrefOffset = out.size();
        StringBuilder xref = new StringBuilder();
        xref.append("xref\n0 ").append(objects.size() + 1).append("\n");
        xref.append("0000000000 65535 f \n");
        for (Integer offset : offsets) {
            xref.append(String.format("%010d 00000 n \n", offset));
        }
        xref.append("trailer\n<< /Size ").append(objects.size() + 1).append(" /Root 1 0 R >>\n");
        xref.append("startxref\n").append(xrefOffset).append("\n%%EOF");
        out.writeBytes(xref.toString().getBytes(StandardCharsets.US_ASCII));
        return out.toByteArray();
    }

    private static List<String> wrapText(String text, int maxLen) {
        List<String> result = new ArrayList<>();
        if (text == null || text.isEmpty()) {
            result.add("");
            return result;
        }
        String remaining = text;
        while (remaining.length() > maxLen) {
            int split = remaining.lastIndexOf(' ', maxLen);
            if (split <= 0) split = maxLen;
            result.add(remaining.substring(0, split));
            remaining = remaining.substring(split).trim();
        }
        result.add(remaining);
        return result;
    }

    private static String sanitizeAscii(String input) {
        if (input == null) return "";
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            if (c >= 32 && c <= 126) {
                sb.append(c);
            } else if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            }
        }
        return sb.toString();
    }

    private static String escapePdfString(String s) {
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }
}
