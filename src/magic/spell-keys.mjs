// Unmodified top-row digits only. Keep browser shortcuts, keypad and text input independent.
export function spellNumberKey(event){
 const target=event.target;
 if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||
 target?.isContentEditable||target?.closest?.("input,textarea,select,[role=textbox],[contenteditable=true]"))return null;
 if(!/^Digit[0-9]$/.test(event.code||""))return null;
 return (Number(event.code.at(-1))+9)%10;
}
