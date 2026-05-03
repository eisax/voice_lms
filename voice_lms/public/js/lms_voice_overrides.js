// File: public/js/lms_voice_overrides.js
// Specifically for Frappe LMS with ProseMirror/CodeX Editor

alert("TTS Script is running!");  
frappe.ready(function() {
    console.log("🔊 TTS Script loaded for LMS");
    
    // Initial attachment after page loads
    setTimeout(() => {
        addReadAloudButtons();
    }, 1500);
    
    // Watch for dynamic content (Vue.js routing)
    let observer = new MutationObserver(function(mutations) {
        // Check if we're on a lesson page
        if (document.querySelector('.text-3xl.font-semibold') || 
            document.querySelector('.ProseMirror')) {
            addReadAloudButtons();
        }
    });
    observer.observe(document.body, { childList: true, subtree: true });
});

function addReadAloudButtons() {
    console.log("🔍 Looking for text elements to add TTS buttons...");
    
    // 1. LESSON TITLE (the big heading)
    let lessonTitle = document.querySelector('.text-3xl.font-semibold');
    if (lessonTitle && !lessonTitle.parentNode.querySelector('.tts-btn-title')) {
        addTTSButton(lessonTitle, 'title', '🔊 Read Title');
    }
    
    // 2. LESSON CONTENT (the main ProseMirror editor content)
    let lessonContent = document.querySelector('.ProseMirror, #editor, .ce-paragraph');
    if (lessonContent && !lessonContent.parentNode.querySelector('.tts-btn-content')) {
        // Get all paragraphs inside the content
        let paragraphs = lessonContent.querySelectorAll('p, .ce-paragraph, div');
        if (paragraphs.length === 0) {
            // If no paragraphs, add button to the container
            addTTSButton(lessonContent, 'content', '🔊 Read Lesson');
        } else {
            // Add button for each paragraph
            paragraphs.forEach((para, idx) => {
                if (para.innerText && para.innerText.trim().length > 20) {
                    addTTSButton(para, `para-${idx}`, '🔊', true);
                }
            });
        }
    }
    
    // 3. SIDEBAR CHAPTER TITLES
    let chapterTitles = document.querySelectorAll('.text-base.text-start.text-ink-gray-9.font-medium');
    chapterTitles.forEach((title, idx) => {
        if (title.innerText && !title.parentNode.querySelector('.tts-btn-chapter')) {
            addTTSButton(title, `chapter-${idx}`, '📖', true);
        }
    });
    
    // 4. LESSON LINKS IN SIDEBAR
    let lessonLinks = document.querySelectorAll('.outline-lesson a');
    lessonLinks.forEach((link, idx) => {
        let lessonText = link.querySelector('.text-sm') || link;
        if (lessonText.innerText && !link.parentNode.querySelector('.tts-btn-lesson')) {
            addTTSButton(lessonText, `lesson-${idx}`, '📚', true);
        }
    });
    
    // 5. NOTES AREA (the text editor)
    let notesArea = document.querySelector('.tiptap.ProseMirror');
    if (notesArea && !notesArea.parentNode.querySelector('.tts-btn-notes')) {
        addTTSButton(notesArea, 'notes', '📝 Read Notes', false, true);
    }
}

function addTTSButton(element, id, buttonText, isSmall = false, isTextarea = false) {
    // Skip if button already exists
    if (element.parentNode.querySelector(`.tts-btn-${id}`)) return;
    
    // Check if element has actual text
    let textToRead = getElementText(element);
    if (!textToRead || textToRead.trim().length === 0) return;
    
    // Create button
    let btn = document.createElement('button');
    btn.innerHTML = buttonText;
    btn.className = `tts-btn-${id} tts-read-button`;
    btn.style.marginLeft = '8px';
    btn.style.padding = isSmall ? '2px 6px' : '4px 10px';
    btn.style.fontSize = isSmall ? '11px' : '12px';
    btn.style.borderRadius = '6px';
    btn.style.border = '1px solid #e2e8f0';
    btn.style.backgroundColor = '#f8fafc';
    btn.style.cursor = 'pointer';
    btn.style.transition = 'all 0.2s';
    btn.title = 'Read aloud';
    
    // Hover effect
    btn.onmouseenter = () => { btn.style.backgroundColor = '#e2e8f0'; };
    btn.onmouseleave = () => { btn.style.backgroundColor = '#f8fafc'; };
    
    // Click handler
    btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        let text = isTextarea ? getElementText(element) : element.innerText;
        readTextAloud(text, btn);
    };
    
    // Insert button after the element
    element.parentNode.insertBefore(btn, element.nextSibling);
    console.log(`✅ Added TTS button for: ${textToRead.substring(0, 50)}...`);
}

function getElementText(element) {
    // Get text from different element types
    if (element.tagName === 'DIV' && element.classList?.contains('ProseMirror')) {
        // For rich text editors, get all paragraphs
        let paragraphs = element.querySelectorAll('p');
        if (paragraphs.length > 0) {
            return Array.from(paragraphs).map(p => p.innerText).join(' ');
        }
        return element.innerText;
    }
    if (element.tagName === 'P' || element.tagName === 'DIV') {
        return element.innerText;
    }
    if (element.value !== undefined) {
        return element.value;
    }
    return element.innerText || element.textContent || '';
}

function readTextAloud(text, button) {
    if (!text || text.trim().length === 0) {
        frappe.msgprint(__('No text to read.'));
        return;
    }
    
    // Clean up text (remove extra whitespace)
    text = text.replace(/\s+/g, ' ').trim();
    
    console.log(`🔊 Reading (${text.length} chars): ${text.substring(0, 100)}...`);
    
    // Stop any ongoing speech
    window.speechSynthesis.cancel();
    
    // Create utterance
    let utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;      // Slightly slower for better comprehension
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    // Change button style while speaking
    let originalHTML = button.innerHTML;
    button.innerHTML = '🔊 Speaking...';
    button.style.backgroundColor = '#cbd5e1';
    
    utterance.onend = () => {
        button.innerHTML = originalHTML;
        button.style.backgroundColor = '#f8fafc';
    };
    
    utterance.onerror = (event) => {
        console.error('TTS Error:', event);
        button.innerHTML = originalHTML;
        button.style.backgroundColor = '#f8fafc';
        frappe.msgprint(__('Error playing speech. Please try again.'));
    };
    
    window.speechSynthesis.speak(utterance);
}

// Also add a floating control panel (optional)
function addFloatingTTSControl() {
    // Check if panel already exists
    if (document.querySelector('.tts-floating-panel')) return;
    
    let panel = document.createElement('div');
    panel.className = 'tts-floating-panel';
    panel.style.position = 'fixed';
    panel.style.bottom = '80px';
    panel.style.right = '20px';
    panel.style.zIndex = '1000';
    panel.style.backgroundColor = '#ffffff';
    panel.style.borderRadius = '12px';
    panel.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
    panel.style.padding = '8px';
    panel.style.display = 'flex';
    panel.style.gap = '8px';
    panel.style.border = '1px solid #e2e8f0';
    
    // Add a "Read Entire Page" button
    let readAllBtn = document.createElement('button');
    readAllBtn.innerHTML = '📖 Read Entire Lesson';
    readAllBtn.style.padding = '8px 16px';
    readAllBtn.style.borderRadius = '8px';
    readAllBtn.style.border = 'none';
    readAllBtn.style.backgroundColor = '#3b82f6';
    readAllBtn.style.color = 'white';
    readAllBtn.style.cursor = 'pointer';
    readAllBtn.style.fontSize = '12px';
    readAllBtn.onclick = () => {
        let mainContent = document.querySelector('.ProseMirror, #editor');
        if (mainContent) {
            let text = getElementText(mainContent);
            // Create a temporary button for the floating panel to animate
            readAllBtn.innerHTML = '🔊 Reading...';
            readTextAloud(text, readAllBtn);
            setTimeout(() => { readAllBtn.innerHTML = '📖 Read Entire Lesson'; }, 100);
        }
    };
    
    // Add a stop button
    let stopBtn = document.createElement('button');
    stopBtn.innerHTML = '⏹️ Stop';
    stopBtn.style.padding = '8px 16px';
    stopBtn.style.borderRadius = '8px';
    stopBtn.style.border = '1px solid #e2e8f0';
    stopBtn.style.backgroundColor = '#f1f5f9';
    stopBtn.style.cursor = 'pointer';
    stopBtn.style.fontSize = '12px';
    stopBtn.onclick = () => {
        window.speechSynthesis.cancel();
        readAllBtn.innerHTML = '📖 Read Entire Lesson';
    };
    
    panel.appendChild(readAllBtn);
    panel.appendChild(stopBtn);
    document.body.appendChild(panel);
}

// Initialize floating panel after page loads
setTimeout(() => {
    addFloatingTTSControl();
}, 2000);