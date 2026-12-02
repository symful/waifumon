// Native context menus interrupt the game's pointer controls, including long presses on touch.
document.addEventListener('contextmenu',event=>event.preventDefault(),{capture:true});
