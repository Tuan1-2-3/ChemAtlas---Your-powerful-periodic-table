export interface DragElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  parentElement?: DragElementLike | null;
}

export interface LinkDragDecisionContext {
  isNativeApp: boolean;
  isTouchPrimary: boolean;
  target: DragElementLike | null | undefined;
}

const EDITABLE_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const DRAGGABLE_LINK_OR_MEDIA_TAGS = new Set(['A', 'IMG']);

/**
 * Returns true if the element (or any ancestor) is a text input or contenteditable field
 * where native text selection, copy/paste, and editing must always remain untouched.
 */
export function isEditableElement(target: DragElementLike | null | undefined): boolean {
  let curr: DragElementLike | null | undefined = target;
  while (curr) {
    const tag = curr.tagName?.toUpperCase();
    if (tag && EDITABLE_TAGS.has(tag)) return true;
    if (curr.isContentEditable) return true;
    const contentEditableAttr = curr.getAttribute?.('contenteditable');
    if (contentEditableAttr === '' || contentEditableAttr === 'true') return true;
    curr = curr.parentElement;
  }
  return false;
}

/**
 * Returns true if the event target is an anchor (<a>) or image (<img>), or nested inside one.
 */
export function isLinkOrImageTarget(target: DragElementLike | null | undefined): boolean {
  let curr: DragElementLike | null | undefined = target;
  while (curr) {
    const tag = curr.tagName?.toUpperCase();
    if (tag && DRAGGABLE_LINK_OR_MEDIA_TAGS.has(tag)) return true;
    curr = curr.parentElement;
  }
  return false;
}

/**
 * Decides whether a `dragstart` event should be prevented:
 * - Desktop mouse users (not native APK & not touch-primary): NEVER prevented (returns false).
 * - Editable inputs/textareas: NEVER prevented (returns false).
 * - Android Capacitor APK or touch-primary mobile web on <a> / <img>: prevented (returns true).
 */
export function shouldPreventLinkDrag({
  isNativeApp,
  isTouchPrimary,
  target,
}: LinkDragDecisionContext): boolean {
  if (!isNativeApp && !isTouchPrimary) {
    return false;
  }
  if (!target || isEditableElement(target)) {
    return false;
  }
  return isLinkOrImageTarget(target);
}

/**
 * Inside the native Android Capacitor shell, suppress browser link/image long-press
 * context menus while keeping native copy/paste menus inside editable inputs.
 */
export function shouldPreventLinkContextMenu({
  isNativeApp,
  target,
}: Pick<LinkDragDecisionContext, 'isNativeApp' | 'target'>): boolean {
  if (!isNativeApp) {
    return false;
  }
  if (!target || isEditableElement(target)) {
    return false;
  }
  return isLinkOrImageTarget(target);
}
