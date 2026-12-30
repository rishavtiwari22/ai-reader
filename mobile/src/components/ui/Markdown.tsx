import type { AlignType, Nodes, PhrasingContent, RootContent, Table } from 'mdast';
import { memo, useMemo, type ReactNode } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { useTheme } from '@/theme/ThemeProvider';
import type { Colors } from '@/theme/tokens';
import { Span, Text } from './Text';

const parser = unified().use(remarkParse).use(remarkGfm);
const HEADING_SIZES = [0, 21, 19, 17, 16, 15, 15];

/** Only web and mail links open; the AI's text could contain any other scheme. */
const openLink = (url: string) => {
  if (/^(https?:|mailto:)/i.test(url)) Linking.openURL(url).catch(() => {});
};

/** Shows AI answers (GitHub-flavoured Markdown) with native text. HTML is shown as plain text. */
export const Markdown = memo(function Markdown({ children }: { children: string }) {
  const { colors } = useTheme();
  const tree = useMemo(() => parser.parse(children), [children]);
  return <View style={styles.blocks}>{tree.children.map((node, i) => block(node, i, colors))}</View>;
});

function block(node: RootContent, key: number, colors: Colors): ReactNode {
  switch (node.type) {
    case 'heading':
      return (
        <Text key={key} selectable size={HEADING_SIZES[node.depth]} weight="semibold" accessibilityRole="header" style={key > 0 && styles.heading}>
          {inline(node.children, colors)}
        </Text>
      );
    case 'paragraph':
      return (
        <Text key={key} selectable>
          {inline(node.children, colors)}
        </Text>
      );
    case 'list':
      return (
        <View key={key} style={styles.list}>
          {node.children.map((item, i) => (
            <View key={i} style={styles.item}>
              <Text color={colors.textMuted} style={styles.marker}>
                {item.checked != null ? (item.checked ? '☑' : '☐') : node.ordered ? `${(node.start ?? 1) + i}.` : '•'}
              </Text>
              <View style={styles.itemBody}>{item.children.map((child, j) => block(child, j, colors))}</View>
            </View>
          ))}
        </View>
      );
    case 'blockquote':
      return (
        <View key={key} style={[styles.quote, { borderLeftColor: colors.border }]}>
          {node.children.map((child, i) => block(child, i, colors))}
        </View>
      );
    case 'code':
      return (
        <ScrollView key={key} horizontal style={[styles.code, { backgroundColor: colors.pressed }]} contentContainerStyle={styles.codeContent}>
          <Text selectable size={13} weight="mono">
            {node.value}
          </Text>
        </ScrollView>
      );
    case 'table':
      return table(node, key, colors);
    case 'thematicBreak':
      return <View key={key} style={[styles.rule, { backgroundColor: colors.border }]} />;
    case 'html':
      return (
        <Text key={key} selectable>
          {node.value}
        </Text>
      );
    case 'definition':
      return null;
    default:
      return 'children' in node ? (
        <View key={key} style={styles.blocks}>
          {(node.children as RootContent[]).map((child, i) => block(child, i, colors))}
        </View>
      ) : null;
  }
}

const ALIGN = { left: 'left', center: 'center', right: 'right' } as const;
const alignment = (value: AlignType | undefined) => (value ? ALIGN[value] : 'left');

function table(node: Table, key: number, colors: Colors) {
  // Columns share widths across rows, sized by their longest cell.
  const widths = node.children[0].children.map((_, col) => {
    const longest = Math.max(...node.children.map((row) => (row.children[col] ? plainText(row.children[col]).length : 0)));
    return Math.min(220, Math.max(72, longest * 8 + 24));
  });
  return (
    <ScrollView key={key} horizontal style={[styles.table, { borderColor: colors.border }]}>
      <View>
        {node.children.map((row, r) => (
          <View key={r} style={[styles.tableRow, { borderTopColor: colors.border, borderTopWidth: r ? 1 : 0 }, r === 0 && { backgroundColor: colors.pressed }]}>
            {row.children.map((cell, c) => (
              <Text key={c} selectable size={14} weight={r === 0 ? 'semibold' : 'regular'} style={[styles.cell, { width: widths[c], textAlign: alignment(node.align?.[c]) }]}>
                {inline(cell.children, colors)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function plainText(node: Nodes): string {
  if ('value' in node) return node.value;
  return 'children' in node ? node.children.map(plainText).join('') : '';
}

function inline(nodes: PhrasingContent[], colors: Colors): ReactNode[] {
  return nodes.map((node, i) => {
    switch (node.type) {
      case 'text':
      case 'html':
        return node.value;
      case 'strong':
        return (
          <Span key={i} weight="semibold">
            {inline(node.children, colors)}
          </Span>
        );
      case 'emphasis':
        return (
          <Span key={i} style={styles.italic}>
            {inline(node.children, colors)}
          </Span>
        );
      case 'delete':
        return (
          <Span key={i} style={styles.strike}>
            {inline(node.children, colors)}
          </Span>
        );
      case 'inlineCode':
        return (
          <Span key={i} weight="mono" style={{ backgroundColor: colors.pressed }}>
            {node.value}
          </Span>
        );
      case 'link':
        return (
          <Span key={i} color={colors.accentText} accessibilityRole="link" onPress={() => openLink(node.url)} style={styles.link}>
            {inline(node.children, colors)}
          </Span>
        );
      case 'break':
        return '\n';
      case 'image':
        return node.alt ?? '';
      default:
        return plainText(node);
    }
  });
}

const styles = StyleSheet.create({
  blocks: { gap: 10 },
  heading: { marginTop: 6 },
  list: { gap: 6 },
  item: { flexDirection: 'row', gap: 8 },
  marker: { minWidth: 18, textAlign: 'right' },
  itemBody: { flex: 1, gap: 6 },
  quote: { borderLeftWidth: 3, paddingLeft: 12, gap: 8 },
  code: { borderRadius: 10, flexGrow: 0 },
  codeContent: { padding: 12 },
  table: { borderWidth: 1, borderRadius: 10, flexGrow: 0 },
  tableRow: { flexDirection: 'row' },
  cell: { paddingHorizontal: 12, paddingVertical: 8 },
  rule: { height: 1, marginVertical: 6 },
  italic: { fontStyle: 'italic' },
  strike: { textDecorationLine: 'line-through' },
  link: { textDecorationLine: 'underline' },
});
