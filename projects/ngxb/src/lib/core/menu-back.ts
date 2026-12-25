/**
 * Puts a way back to the parent into a submenu. Bootstrap's CSS shows it only where the submenu
 * takes the place of its parent.
 */
export function ɵaddMenuBack(submenu: HTMLElement, onPress: () => void): HTMLElement {
  const document = submenu.ownerDocument;
  const row = document.createElement(submenu.matches('ul, ol, menu') ? 'li' : 'div');
  const button = document.createElement('button');
  row.className = 'menu-back';
  button.className = 'menu-item';
  button.type = 'button';
  button.addEventListener('click', onPress);
  row.append(button);
  submenu.prepend(row);
  return button;
}
