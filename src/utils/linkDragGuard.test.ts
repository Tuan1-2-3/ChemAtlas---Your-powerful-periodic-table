import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isEditableElement,
  isLinkOrImageTarget,
  shouldPreventLinkContextMenu,
  shouldPreventLinkDrag,
  type DragElementLike,
} from './linkDragGuard';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');

function el(tagName: string, parentElement: DragElementLike | null = null, extra?: Partial<DragElementLike>): DragElementLike {
  return { tagName, parentElement, ...extra };
}

test('desktop mouse users NEVER have link or image dragging blocked', () => {
  const anchor = el('A');
  const nestedSpan = el('SPAN', anchor);
  const img = el('IMG');

  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: false, target: anchor }), false);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: false, target: nestedSpan }), false);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: false, target: img }), false);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: false, target: anchor }), false);
});

test('Android APK and mobile touch devices block link/image dragging but preserve editable inputs', () => {
  const anchor = el('A');
  const nestedIcon = el('SVG', anchor);
  const img = el('IMG');
  const input = el('INPUT');
  const textarea = el('TEXTAREA');
  const editableDiv = el('DIV', null, { isContentEditable: true });
  const plainButton = el('BUTTON');

  // Mobile touch browser
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: anchor }), true);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: nestedIcon }), true);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: img }), true);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: input }), false);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: textarea }), false);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: editableDiv }), false);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: false, isTouchPrimary: true, target: plainButton }), false);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: false, target: anchor }), false);

  // Android Capacitor APK (even if touch detection misreports)
  assert.equal(shouldPreventLinkDrag({ isNativeApp: true, isTouchPrimary: false, target: anchor }), true);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: true, isTouchPrimary: false, target: nestedIcon }), true);
  assert.equal(shouldPreventLinkDrag({ isNativeApp: true, isTouchPrimary: false, target: input }), false);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: true, target: anchor }), true);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: true, target: img }), true);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: true, target: input }), false);
  assert.equal(shouldPreventLinkContextMenu({ isNativeApp: true, target: textarea }), false);

  assert.equal(isEditableElement(input), true);
  assert.equal(isEditableElement(anchor), false);
  assert.equal(isLinkOrImageTarget(nestedIcon), true);
  assert.equal(isLinkOrImageTarget(plainButton), false);
});

test('CSS scoping and Android workflow protect Android WebView without disabling desktop link drag', () => {
  const css = fs.readFileSync(path.join(ROOT_DIR, 'src/index.css'), 'utf8');
  assert.match(css, /@media \(hover: none\), \(pointer: coarse\)/);
  assert.match(css, /html\[data-native-app="1"\] a/);

  const androidWorkflow = fs.readFileSync(
    path.join(ROOT_DIR, '.github/workflows/build-android.yml'),
    'utf8',
  );
  assert.match(androidWorkflow, /setOnLongClickListener/);
  assert.match(androidWorkflow, /SRC_ANCHOR_TYPE/);
  assert.match(androidWorkflow, /SRC_IMAGE_ANCHOR_TYPE/);

  // Ensure no anchor tag hardcodes draggable={false}, which would break desktop link dragging
  const appTsx = fs.readFileSync(path.join(ROOT_DIR, 'src/App.tsx'), 'utf8');
  const compoundsTsx = fs.readFileSync(path.join(ROOT_DIR, 'src/components/CompoundsView.tsx'), 'utf8');
  assert.doesNotMatch(appTsx, /draggable=\{false\}/);
  assert.doesNotMatch(compoundsTsx, /draggable=\{false\}/);
});
