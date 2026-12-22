// Shared page bookmark state; call after toggling and whenever the visible page changes.
function refreshPageBookmark(){
 if(!reader)return;
 const button=document.querySelector('[data-action="bookmark-page"]');if(!button)return;
 const active=bookmarks.pages.some(p=>p.id===reader.chapter.id&&p.edition===reader.edition&&p.page===reader.page);
 button.setAttribute("aria-pressed",String(active));button.setAttribute("title",active?"Remove page bookmark":"Bookmark current page");
}
