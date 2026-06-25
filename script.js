document.addEventListener('DOMContentLoaded', function() {
    // =============================================
    // توابع امنیتی
    // =============================================
    async function hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hash))
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }

    async function verifyPassword(password, hashedPassword) {
        const newHash = await hashPassword(password);
        return newHash === hashedPassword;
    }

    function sanitizeInput(input) {
        if (typeof input !== 'string') return '';
        const div = document.createElement('div');
        div.textContent = input;
        return div.innerHTML;
    }

    function isValidUsername(username) {
        const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
        return usernameRegex.test(username);
    }

    function isValidName(name) {
        const nameRegex = /^[\u0600-\u06FF\s]{2,30}$/;
        return nameRegex.test(name);
    }

    function isValidPassword(password) {
        return password && password.length >= 6;
    }

    function validateImageFile(file) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            throw new Error('فقط فایل‌های تصویری مجاز هستند');
        }
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
            throw new Error('حجم فایل باید کمتر از 5 مگابایت باشد');
        }
        return true;
    }

    function validateMediaFile(file, type) {
        let allowedTypes = [];
        let maxSize = 0;
        
        switch(type) {
            case 'image':
                allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
                maxSize = 5 * 1024 * 1024;
                break;
            case 'video':
                allowedTypes = ['video/mp4', 'video/webm', 'video/ogg'];
                maxSize = 20 * 1024 * 1024;
                break;
            case 'audio':
                allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm'];
                maxSize = 10 * 1024 * 1024;
                break;
            case 'file':
                maxSize = 50 * 1024 * 1024;
                break;
        }
        
        if (type !== 'file' && !allowedTypes.includes(file.type)) {
            throw new Error('نوع فایل نامعتبر');
        }
        if (file.size > maxSize) {
            throw new Error(`حجم فایل باید کمتر از ${maxSize / (1024 * 1024)} مگابایت باشد`);
        }
        return true;
    }

    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function generateId() {
        return Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    let loginAttempts = JSON.parse(localStorage.getItem('loginAttempts')) || {};

    function checkLoginAttempts(username) {
        const now = Date.now();
        const userAttempts = loginAttempts[username] || { count: 0, lastAttempt: 0 };
        
        if (now - userAttempts.lastAttempt > 15 * 60 * 1000) {
            userAttempts.count = 0;
        }
        if (userAttempts.count >= 5) {
            const timeLeft = Math.ceil((15 * 60 * 1000 - (now - userAttempts.lastAttempt)) / 1000 / 60);
            throw new Error(`حساب شما به مدت ${timeLeft} دقیقه قفل شده است`);
        }
        return userAttempts;
    }

    function updateLoginAttempts(username, success) {
        if (!loginAttempts[username]) {
            loginAttempts[username] = { count: 0, lastAttempt: 0 };
        }
        if (success) {
            loginAttempts[username].count = 0;
        } else {
            loginAttempts[username].count++;
            loginAttempts[username].lastAttempt = Date.now();
        }
        localStorage.setItem('loginAttempts', JSON.stringify(loginAttempts));
    }

    function safeInnerHTML(element, content) {
        if (!element) return;
        element.textContent = content || '';
    }

    // =============================================
    // متغیرهای اصلی
    // =============================================
    const authContainer = document.getElementById('authContainer');
    const chatContainer = document.getElementById('chatContainer');
    const authForm = document.getElementById('authForm');
    const authTitle = document.getElementById('authTitle');
    const authButton = document.getElementById('authButton');
    const nameField = document.getElementById('nameField');
    const switchText = document.getElementById('switchText');
    const switchLink = document.getElementById('switchLink');
    const errorMessage = document.getElementById('errorMessage');
    const logoutButton = document.getElementById('logoutButton');
    
    const chatMessages = document.getElementById('chatMessages');
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendButton');
    const welcomeMessage = document.querySelector('.welcome-message');
    const chatTitle = document.getElementById('chatTitle');
    
    const currentChatInfo = document.getElementById('currentChatInfo');
    const currentChatAvatar = document.getElementById('currentChatAvatar');
    const currentChatName = document.getElementById('currentChatName');
    const currentChatStatus = document.getElementById('currentChatStatus');
    const typingIndicator = document.getElementById('typingIndicator');
    
    const usersList = document.getElementById('usersList');
    const usersTabs = document.querySelectorAll('.users-tab');
    const onlineCount = document.getElementById('onlineCount');
    const userSearch = document.getElementById('userSearch');
    
    const headerAvatar = document.getElementById('headerAvatar');
    const userAvatar = document.getElementById('userAvatar');
    const verifiedBadge = document.getElementById('verifiedBadge');
    const profileModal = document.getElementById('profileModal');
    const profileAvatar = document.getElementById('profileAvatar');
    const profileName = document.getElementById('profileName');
    const profileUsername = document.getElementById('profileUsername');
    const profileBio = document.getElementById('profileBio');
    const profileVerifiedBadge = document.getElementById('profileVerifiedBadge');
    const closeProfile = document.getElementById('closeProfile');
    const editProfileBtn = document.getElementById('editProfileBtn');
    const changeAvatarBtn = document.getElementById('changeAvatarBtn');
    const removeAvatarBtn = document.getElementById('removeAvatarBtn');
    const avatarUpload = document.getElementById('avatarUpload');
    
    const editProfileForm = document.getElementById('editProfileForm');
    const editName = document.getElementById('editName');
    const editBio = document.getElementById('editBio');
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    const cancelEditBtn = document.getElementById('cancelEditBtn');
    
    const mediaModal = document.getElementById('mediaModal');
    const modalImage = document.getElementById('modalImage');
    const modalVideo = document.getElementById('modalVideo');
    const closeMediaModal = document.getElementById('closeMediaModal');
    
    const mediaPreview = document.getElementById('mediaPreview');
    const previewImage = document.getElementById('previewImage');
    const previewVideo = document.getElementById('previewVideo');
    const removePreview = document.getElementById('removePreview');
    
    const imageBtn = document.getElementById('imageBtn');
    const videoBtn = document.getElementById('videoBtn');
    const audioBtn = document.getElementById('audioBtn');
    const fileBtn = document.getElementById('fileBtn');
    const imageUpload = document.getElementById('imageUpload');
    const videoUpload = document.getElementById('videoUpload');
    const audioUpload = document.getElementById('audioUpload');
    const fileUpload = document.getElementById('fileUpload');
    const emojiBtn = document.getElementById('emojiBtn');

    const profileBtnFromHeader = document.getElementById('profileBtnFromHeader');
    const themeToggle = document.getElementById('themeToggle');
    
    // عناصر گروه
    const groupModal = document.getElementById('groupModal');
    const groupName = document.getElementById('groupName');
    const groupMembersSelect = document.getElementById('groupMembersSelect');
    const createGroupBtn = document.getElementById('createGroupBtn');
    const cancelGroupBtn = document.getElementById('cancelGroupBtn');
    
    // عناصر پاسخ به پیام
    const replyPreview = document.getElementById('replyPreview');
    const replySender = document.getElementById('replySender');
    const replyText = document.getElementById('replyText');
    const replyClose = document.getElementById('replyClose');
    
    // عناصر ایموجی
    const emojiPanel = document.getElementById('emojiPanel');
    const emojiGrid = document.getElementById('emojiGrid');
    const stickerGrid = document.getElementById('stickerGrid');
    const emojiTabs = document.querySelectorAll('.emoji-tab');
    
    // =============================================
    // متغیرهای وضعیت
    // =============================================
    let isLoginMode = true;
    let users = JSON.parse(localStorage.getItem('chatUsers')) || [];
    let verifiedUsers = JSON.parse(localStorage.getItem('verifiedUsers')) || ['MALEK'];
    let userAvatars = JSON.parse(localStorage.getItem('userAvatars')) || {};
    let userProfiles = JSON.parse(localStorage.getItem('userProfiles')) || {};
    let onlineUsers = JSON.parse(localStorage.getItem('onlineUsers')) || [];
    let bannedUsers = JSON.parse(localStorage.getItem('bannedUsers')) || [];
    let mutedUsers = JSON.parse(localStorage.getItem('mutedUsers')) || [];
    let groups = JSON.parse(localStorage.getItem('groups')) || [];
    let groupMessages = JSON.parse(localStorage.getItem('groupMessages')) || {};
    
    let currentUserData = null;
    let selectedUser = null;
    let selectedGroup = null;
    let activeTab = 'online';
    let searchQuery = '';
    let currentTheme = localStorage.getItem('theme') || 'dark';
    
    let currentMediaFile = null;
    let currentMediaType = null;
    
    let pollingInterval = null;
    let isPollingActive = false;
    
    let replyToMessage = null;
    let editingMessage = null;

    // =============================================
    // ایموجی‌ها و استیکرها
    // =============================================
    const emojis = [
        '😊', '😂', '🤣', '❤️', '💛', '💚', '💙', '💜',
        '🖤', '🤍', '💔', '💕', '💞', '💓', '💗', '💖',
        '✨', '🌟', '⭐', '🌙', '☀️', '🔥', '💫', '🌈',
        '👍', '👎', '👏', '🙌', '🤝', '✌️', '🤞', '🤟',
        '🎉', '🎊', '🎈', '🎁', '🎀', '🎂', '🍕', '🍔',
        '🌹', '🌸', '🌺', '🌻', '🌷', '🌿', '🍀', '🌴',
        '😍', '🥰', '😘', '😗', '😙', '😚', '🥲', '😋',
        '😎', '🤓', '🧐', '🤗', '🤔', '🤫', '🤭', '🫡'
    ];

    const stickers = [
        '🧸', '🐻', '🐼', '🐨', '🦊', '🐰', '🐱', '🐶',
        '🐺', '🦝', '🦄', '🐴', '🦓', '🐯', '🦁', '🐮',
        '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🦅', '🦉',
        '🐙', '🦑', '🐬', '🐳', '🐋', '🦈', '🐊', '🐉'
    ];

    // =============================================
    // مقداردهی اولیه کاربران
    // =============================================
    async function initializeUsers() {
        users = users.filter(u => u.username !== 'Poshtibani' && u.username !== 'پشتیبانی');
        
        const malekExists = users.find(u => u.username === 'MALEK');
        if (!malekExists) {
            const hashedPassword = await hashPassword('MALEK11NEYMAR');
            const malekUser = {
                id: 'malek001',
                name: 'مالک',
                username: 'MALEK',
                password: hashedPassword,
                isAdmin: true,
                isOwner: true
            };
            users.push(malekUser);
            
            if (!userProfiles['MALEK']) {
                userProfiles['MALEK'] = {
                    bio: '👑 مالک و بنیان‌گذار NJR',
                    lastSeen: new Date().toISOString()
                };
            }
            
            if (!onlineUsers.includes('MALEK')) {
                onlineUsers.push('MALEK');
            }
            
            if (!verifiedUsers.includes('MALEK')) {
                verifiedUsers.push('MALEK');
            }
        }
        
        localStorage.setItem('chatUsers', JSON.stringify(users));
        localStorage.setItem('onlineUsers', JSON.stringify(onlineUsers));
        localStorage.setItem('userProfiles', JSON.stringify(userProfiles));
        localStorage.setItem('verifiedUsers', JSON.stringify(verifiedUsers));
        localStorage.setItem('bannedUsers', JSON.stringify(bannedUsers));
        localStorage.setItem('mutedUsers', JSON.stringify(mutedUsers));
    }

    // =============================================
    // توابع کمکی
    // =============================================
    function generateAvatar(name) {
        if (!name) return 'ن';
        return sanitizeInput(name.charAt(0));
    }
    
    function generateColor(name) {
        const colors = [
            'linear-gradient(135deg, #d4a853, #b8923a)',
            'linear-gradient(135deg, #FF5E62, #FF9966)',
            'linear-gradient(135deg, #42e695, #3bb2b8)',
            'linear-gradient(135deg, #FFD26F, #3677FF)',
            'linear-gradient(135deg, #C56CD6, #3425AF)'
        ];
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
    }
    
    function isUserVerified(username) {
        return verifiedUsers.includes(username);
    }
    
    function isUserOnline(username) {
        return onlineUsers.includes(username);
    }
    
    function isUserBanned(username) {
        return bannedUsers.includes(username);
    }
    
    function isUserMuted(username) {
        return mutedUsers.includes(username);
    }
    
    function isUserOwner(username) {
        return username === 'MALEK';
    }
    
    function getUserByUsername(username) {
        return users.find(u => u.username === username);
    }
    
    function getGroupById(groupId) {
        return groups.find(g => g.id === groupId);
    }
    
    function getChatKey(user1, user2) {
        if (!user1 || !user2) return 'invalid_chat';
        return `chat_${[user1, user2].sort().join('_')}`;
    }
    
    function getGroupChatKey(groupId) {
        return `group_chat_${groupId}`;
    }
    
    function updateVerifiedDisplay() {
        if (currentUserData && isUserVerified(currentUserData.username)) {
            verifiedBadge.style.display = 'flex';
            profileVerifiedBadge.style.display = 'inline';
            profileAvatar.classList.add('verified');
        } else {
            verifiedBadge.style.display = 'none';
            profileVerifiedBadge.style.display = 'none';
            profileAvatar.classList.remove('verified');
        }
    }
    
    function loadUserAvatar(username, avatarElement) {
        if (!avatarElement) return;
        if (userAvatars[username]) {
            avatarElement.style.backgroundImage = `url(${userAvatars[username]})`;
            avatarElement.innerHTML = '';
            avatarElement.style.backgroundSize = 'cover';
            avatarElement.style.backgroundPosition = 'center';
        } else {
            avatarElement.style.backgroundImage = 'none';
            const user = users.find(u => u.username === username);
            if (user) {
                avatarElement.innerHTML = generateAvatar(user.name);
                avatarElement.style.background = generateColor(user.name);
            }
        }
    }

    // =============================================
    // سیستم تم
    // =============================================
    function setTheme(theme) {
        currentTheme = theme;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        const icon = themeToggle.querySelector('i');
        if (theme === 'light') {
            icon.className = 'fas fa-sun';
        } else {
            icon.className = 'fas fa-moon';
        }
    }

    function toggleTheme() {
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        setTheme(newTheme);
    }

    // =============================================
    // سیستم دریافت خودکار پیام
    // =============================================
    function checkForNewMessages(currentUsername) {
        if (!currentUsername) return [];

        const newMessages = [];
        const allChatKeys = [];

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith('chat_') || key.startsWith('group_chat_')) && key.includes(currentUsername)) {
                allChatKeys.push(key);
            }
        }

        allChatKeys.forEach(chatKey => {
            const messages = JSON.parse(localStorage.getItem(chatKey)) || [];
            const lastSeenKey = `last_seen_${currentUsername}_${chatKey}`;
            const lastSeen = parseInt(localStorage.getItem(lastSeenKey)) || 0;

            messages.forEach(message => {
                const messageTime = new Date(message.timestamp).getTime();
                if (messageTime > lastSeen && message.senderUsername !== currentUsername) {
                    newMessages.push({
                        chatKey: chatKey,
                        message: message,
                        senderUsername: message.senderUsername
                    });
                }
            });
        });

        return newMessages;
    }

    function markMessagesAsRead(username, chatKey) {
        const lastSeenKey = `last_seen_${username}_${chatKey}`;
        localStorage.setItem(lastSeenKey, Date.now().toString());
    }

    function showNewMessageIndicator(senderUsername) {
        const userItems = usersList.querySelectorAll('.user-item');
        userItems.forEach(item => {
            const usernameElement = item.querySelector('.user-username');
            if (usernameElement && usernameElement.textContent === `@${senderUsername}`) {
                const oldIndicator = item.querySelector('.new-message-dot');
                if (oldIndicator) oldIndicator.remove();

                const dot = document.createElement('span');
                dot.className = 'new-message-dot';
                dot.style.cssText = `
                    position: absolute;
                    top: 8px;
                    left: 8px;
                    width: 14px;
                    height: 14px;
                    background: #ff4757;
                    border-radius: 50%;
                    border: 2px solid #0a0a0a;
                    animation: pulse-dot 1.5s ease-in-out infinite;
                    z-index: 10;
                    box-shadow: 0 0 10px rgba(255, 71, 87, 0.5);
                `;
                item.style.position = 'relative';
                item.appendChild(dot);
            }
        });
    }

    function updateNewMessageIndicators() {
        if (selectedUser) {
            const chatKey = getChatKey(currentUserData.username, selectedUser.username);
            markMessagesAsRead(currentUserData.username, chatKey);
        }
        if (selectedGroup) {
            const chatKey = getGroupChatKey(selectedGroup.id);
            markMessagesAsRead(currentUserData.username, chatKey);
        }
        document.querySelectorAll('.new-message-dot').forEach(dot => dot.remove());
    }

    function startMessagePolling() {
        if (isPollingActive) return;
        isPollingActive = true;
        
        const styleForDot = document.createElement('style');
        styleForDot.textContent = `
            @keyframes pulse-dot {
                0%, 100% { transform: scale(1); opacity: 1; }
                50% { transform: scale(1.4); opacity: 0.6; }
            }
        `;
        document.head.appendChild(styleForDot);

        pollingInterval = setInterval(() => {
            if (!currentUserData) return;

            const newMessages = checkForNewMessages(currentUserData.username);

            newMessages.forEach(({ chatKey, message, senderUsername }) => {
                // بررسی چت خصوصی یا گروهی
                const isGroupChat = chatKey.startsWith('group_chat_');
                const isCurrentChat = isGroupChat ? 
                    (selectedGroup && chatKey === getGroupChatKey(selectedGroup.id)) :
                    (selectedUser && chatKey === getChatKey(currentUserData.username, selectedUser.username));
                
                if (isCurrentChat) {
                    const senderUser = getUserByUsername(senderUsername);
                    if (senderUser || isGroupChat) {
                        addMessageToChat(message, false, false, isGroupChat);
                        markMessagesAsRead(currentUserData.username, chatKey);
                        document.querySelectorAll('.new-message-dot').forEach(dot => dot.remove());
                    }
                } else {
                    showNewMessageIndicator(senderUsername);
                }

                showMessageNotification(message);
            });

            if (newMessages.length > 0) {
                loadUsersList();
            }
        }, 2000);
    }

    function stopMessagePolling() {
        if (pollingInterval) {
            clearInterval(pollingInterval);
            pollingInterval = null;
            isPollingActive = false;
        }
    }

    // =============================================
    // نمایش نوتیفیکیشن
    // =============================================
    function showMessageNotification(message) {
        if ('Notification' in window && Notification.permission === 'granted') {
            const senderUser = getUserByUsername(message.senderUsername);
            const senderName = senderUser ? senderUser.name : message.senderUsername;
            new Notification(`پیام جدید از ${senderName}`, {
                body: message.text || '📎 پیام رسانه‌ای دریافت کردید',
                icon: '/favicon.ico'
            });
        }
    }

    if ('Notification' in window) {
        Notification.requestPermission();
    }

    // =============================================
    // سیستم تایپ کردن
    // =============================================
    let typingTimeout = null;
    let isTyping = false;

    function sendTypingStatus() {
        if (!selectedUser && !selectedGroup) return;
        
        const chatKey = selectedUser ? 
            getChatKey(currentUserData.username, selectedUser.username) :
            getGroupChatKey(selectedGroup.id);
        
        const typingKey = `typing_${chatKey}`;
        localStorage.setItem(typingKey, currentUserData.username);
        
        if (typingTimeout) {
            clearTimeout(typingTimeout);
        }
        
        typingTimeout = setTimeout(() => {
            localStorage.removeItem(typingKey);
        }, 3000);
    }

    function checkTypingStatus() {
        if (!selectedUser && !selectedGroup) return;
        
        const chatKey = selectedUser ? 
            getChatKey(currentUserData.username, selectedUser.username) :
            getGroupChatKey(selectedGroup.id);
        
        const typingKey = `typing_${chatKey}`;
        const typingUser = localStorage.getItem(typingKey);
        
        if (typingUser && typingUser !== currentUserData.username) {
            typingIndicator.style.display = 'flex';
            const user = getUserByUsername(typingUser);
            typingIndicator.innerHTML = `<span>${user ? user.name : typingUser} در حال تایپ...</span>`;
        } else {
            typingIndicator.style.display = 'none';
        }
    }

    // =============================================
    // لیست کاربران و گروه‌ها
    // =============================================
    function loadUsersList() {
        if (!usersList) return;
        usersList.innerHTML = '';
        
        let usersToShow = [];
        
        if (activeTab === 'online') {
            usersToShow = users.filter(user => 
                user.username !== currentUserData.username && 
                isUserOnline(user.username) &&
                !isUserBanned(user.username)
            );
        } else if (activeTab === 'groups') {
            // نمایش گروه‌ها
            groups.forEach(group => {
                if (group.members.includes(currentUserData.username)) {
                    usersToShow.push({
                        id: group.id,
                        name: group.name,
                        username: group.id,
                        isGroup: true,
                        members: group.members,
                        admin: group.admin
                    });
                }
            });
        } else {
            usersToShow = users.filter(user => 
                user.username !== currentUserData.username &&
                !isUserBanned(user.username)
            );
        }
        
        if (searchQuery) {
            usersToShow = usersToShow.filter(user => 
                user.name.includes(searchQuery) || 
                (user.username && user.username.includes(searchQuery))
            );
        }
        
        // مرتب‌سازی
        if (activeTab !== 'groups') {
            usersToShow.sort((a, b) => {
                if (a.username === 'MALEK') return -1;
                if (b.username === 'MALEK') return 1;
                if (isUserOnline(a.username) && !isUserOnline(b.username)) return -1;
                if (!isUserOnline(a.username) && isUserOnline(b.username)) return 1;
                return 0;
            });
        }
        
        const onlineCountValue = users.filter(user => 
            user.username !== currentUserData.username && 
            isUserOnline(user.username) &&
            !isUserBanned(user.username)
        ).length;
        if (onlineCount) {
            onlineCount.textContent = `${onlineCountValue} آنلاین`;
        }
        
        usersToShow.forEach(item => {
            const isGroup = item.isGroup || false;
            const userItem = document.createElement('div');
            userItem.className = 'user-item';
            if (isGroup) {
                userItem.classList.add('group-item');
            }
            userItem.setAttribute('data-username', item.username || item.id);
            
            const isActive = isGroup ? 
                (selectedGroup && selectedGroup.id === item.id) :
                (selectedUser && selectedUser.username === item.username);
            
            if (isActive) {
                userItem.classList.add('active');
            }
            
            let avatarHtml = '';
            let nameHtml = '';
            let usernameHtml = '';
            let statusHtml = '';
            
            if (isGroup) {
                avatarHtml = `<div class="user-avatar-small group-avatar"><i class="fas fa-users"></i></div>`;
                nameHtml = `<div class="user-name">${sanitizeInput(item.name)} <span class="user-badge group-badge">گروه</span></div>`;
                usernameHtml = `<div class="user-username">${item.members.length} عضو</div>`;
                statusHtml = `<div class="user-status-text">گروه</div>`;
            } else {
                const status = isUserOnline(item.username) ? 'online' : 'offline';
                const statusText = isUserOnline(item.username) ? 'آنلاین' : 'آفلاین';
                const isOwner = isUserOwner(item.username);
                
                avatarHtml = `
                    <div class="user-avatar-small" id="list-avatar-${item.username}">
                        ${generateAvatar(item.name)}
                        <div class="user-status ${status}"></div>
                    </div>
                `;
                nameHtml = `
                    <div class="user-name">
                        ${sanitizeInput(item.name)}
                        ${isUserVerified(item.username) ? '<span class="verified-text"><i class="fas fa-check-circle"></i></span>' : ''}
                        ${isOwner ? '<span class="user-badge">👑 مالک</span>' : ''}
                        ${item.isAdmin && !isOwner ? '<span class="user-badge">ادمین</span>' : ''}
                        ${isUserMuted(item.username) ? '<span style="color:#f39c12;"><i class="fas fa-volume-mute"></i></span>' : ''}
                    </div>
                `;
                usernameHtml = `<div class="user-username">@${sanitizeInput(item.username)}</div>`;
                statusHtml = `<div class="user-status-text">${statusText}</div>`;
            }
            
            userItem.innerHTML = `
                ${avatarHtml}
                <div class="user-info-small">
                    ${nameHtml}
                    ${usernameHtml}
                    ${statusHtml}
                </div>
            `;
            
            userItem.addEventListener('click', () => {
                if (isGroup) {
                    selectGroup(item);
                } else {
                    selectUser(item);
                }
            });
            
            usersList.appendChild(userItem);
            
            if (!isGroup) {
                const avatarElement = document.getElementById(`list-avatar-${item.username}`);
                if (avatarElement) {
                    loadUserAvatar(item.username, avatarElement);
                }
            }
        });
        
        if (usersToShow.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'welcome-message';
            emptyMessage.style.padding = '30px 20px';
            emptyMessage.style.fontSize = '0.9rem';
            
            if (searchQuery) {
                emptyMessage.innerHTML = `
                    <i class="fas fa-search"></i>
                    <p>هیچ کاربری با "${sanitizeInput(searchQuery)}" یافت نشد</p>
                `;
            } else {
                emptyMessage.innerHTML = `
                    <i class="fas fa-users"></i>
                    <p>${activeTab === 'online' ? 'هیچ کاربر آنلاینی وجود ندارد' : 
                        activeTab === 'groups' ? 'هیچ گروهی ایجاد نشده است' : 
                        'هیچ کاربری وجود ندارد'}</p>
                `;
            }
            
            usersList.appendChild(emptyMessage);
        }
    }

    // =============================================
    // انتخاب کاربر و گروه
    // =============================================
    function selectUser(user) {
        if (!user || !user.username) return;
        selectedUser = user;
        selectedGroup = null;
        
        updateNewMessageIndicators();
        updateChatHeader(user, false);
        loadUsersList();
        loadChatMessages(false);
    }

    function selectGroup(group) {
        if (!group || !group.id) return;
        selectedGroup = group;
        selectedUser = null;
        
        updateNewMessageIndicators();
        updateChatHeader(group, true);
        loadUsersList();
        loadChatMessages(true);
    }

    function updateChatHeader(item, isGroup) {
        currentChatInfo.style.display = 'flex';
        chatTitle.style.display = 'none';
        
        if (isGroup) {
            currentChatAvatar.className = 'current-chat-avatar group-chat-avatar';
            currentChatAvatar.innerHTML = '<i class="fas fa-users"></i>';
            currentChatAvatar.style.background = 'linear-gradient(135deg, #b8923a, #d4a853)';
            safeInnerHTML(currentChatName, item.name + ' 🏠');
            safeInnerHTML(currentChatStatus, `${item.members.length} عضو`);
            currentChatStatus.style.color = '#d4a853';
        } else {
            currentChatAvatar.className = 'current-chat-avatar';
            loadUserAvatar(item.username, currentChatAvatar);
            safeInnerHTML(currentChatName, item.name);
            safeInnerHTML(currentChatStatus, isUserOnline(item.username) ? 'آنلاین' : 'آفلاین');
            currentChatStatus.style.color = isUserOnline(item.username) ? '#2ecc71' : '#666666';
        }
        
        typingIndicator.style.display = 'none';
        
        currentChatAvatar.addEventListener('click', () => {
            if (isGroup) {
                // نمایش اطلاعات گروه
                alert(`گروه: ${item.name}\nاعضا: ${item.members.join(', ')}`);
            } else {
                showUserProfile(item);
            }
        });
    }

    // =============================================
    // بارگذاری پیام‌ها
    // =============================================
    function loadChatMessages(isGroup) {
        chatMessages.innerHTML = '';
        
        let messages = [];
        let chatKey = '';
        
        if (isGroup && selectedGroup) {
            chatKey = getGroupChatKey(selectedGroup.id);
            messages = JSON.parse(localStorage.getItem(chatKey)) || [];
        } else if (!isGroup && selectedUser) {
            chatKey = getChatKey(currentUserData.username, selectedUser.username);
            messages = JSON.parse(localStorage.getItem(chatKey)) || [];
        } else {
            return;
        }
        
        markMessagesAsRead(currentUserData.username, chatKey);
        
        messages.forEach(msg => {
            const isSent = msg.senderUsername === currentUserData.username;
            addMessageToChat(msg, isSent, false, isGroup);
        });
        
        if (messages.length === 0) {
            const name = isGroup ? selectedGroup.name : selectedUser.name;
            const welcomeMsg = document.createElement('div');
            welcomeMsg.className = 'welcome-message';
            welcomeMsg.innerHTML = `
                <i class="fas fa-${isGroup ? 'users' : 'comment'}"></i>
                <h3>شروع گفتگو در ${sanitizeInput(name)}</h3>
                <p>اولین پیام را ارسال کنید</p>
            `;
            chatMessages.appendChild(welcomeMsg);
        }
        
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function saveMessage(message, isGroup) {
        if (!selectedUser && !selectedGroup) return;
        
        let chatKey = '';
        if (isGroup && selectedGroup) {
            chatKey = getGroupChatKey(selectedGroup.id);
        } else if (!isGroup && selectedUser) {
            chatKey = getChatKey(currentUserData.username, selectedUser.username);
        } else {
            return;
        }
        
        const messages = JSON.parse(localStorage.getItem(chatKey)) || [];
        messages.push(message);
        localStorage.setItem(chatKey, JSON.stringify(messages));
    }

    // =============================================
    // نمایش پروفایل
    // =============================================
    function showUserProfile(user) {
        if (!user) return;
        
        const profile = userProfiles[user.username] || {};
        const isOwner = isUserOwner(user.username);
        
        safeInnerHTML(profileName, user.name + (isOwner ? ' 👑' : ''));
        safeInnerHTML(profileUsername, `@${user.username}`);
        safeInnerHTML(profileBio, profile.bio || 'این کاربر هنوز بیوگرافی اضافه نکرده است');
        
        if (isUserVerified(user.username)) {
            profileVerifiedBadge.style.display = 'inline';
            profileAvatar.classList.add('verified');
        } else {
            profileVerifiedBadge.style.display = 'none';
            profileAvatar.classList.remove('verified');
        }
        
        loadUserAvatar(user.username, profileAvatar);
        
        editProfileBtn.style.display = 'none';
        changeAvatarBtn.style.display = 'none';
        removeAvatarBtn.style.display = 'none';
        editProfileForm.style.display = 'none';
        
        profileModal.style.display = 'flex';
    }

    function loadProfileData() {
        if (!currentUserData) return;
        
        const profile = userProfiles[currentUserData.username] || {};
        const isOwner = isUserOwner(currentUserData.username);
        
        safeInnerHTML(profileName, currentUserData.name + (isOwner ? ' 👑' : ''));
        safeInnerHTML(profileUsername, `@${currentUserData.username}`);
        safeInnerHTML(profileBio, profile.bio || 'هنوز بیوگرافی اضافه نکرده‌اید');
        
        if (isUserVerified(currentUserData.username)) {
            profileVerifiedBadge.style.display = 'inline';
            profileAvatar.classList.add('verified');
        } else {
            profileVerifiedBadge.style.display = 'none';
            profileAvatar.classList.remove('verified');
        }
        
        loadUserAvatar(currentUserData.username, profileAvatar);
        
        editName.value = currentUserData.name;
        editBio.value = profile.bio || '';
        
        editProfileBtn.style.display = 'flex';
        changeAvatarBtn.style.display = 'flex';
        removeAvatarBtn.style.display = 'flex';
    }

    // =============================================
    // ارسال پیام
    // =============================================
    function addMessageToChat(message, isSent, saveToStorage = true, isGroup = false) {
        if (!message.text && !message.media) return;
        
        const welcomeEl = chatMessages.querySelector('.welcome-message');
        if (welcomeEl) welcomeEl.remove();
        
        const messageContainer = document.createElement('div');
        messageContainer.classList.add('message-container');
        messageContainer.classList.add(isSent ? 'sent' : 'received');
        
        const messageAvatar = document.createElement('div');
        messageAvatar.classList.add('message-avatar');
        
        let senderUsername = message.senderUsername || 'unknown';
        let senderUser = getUserByUsername(senderUsername);
        
        if (isGroup && !isSent) {
            messageAvatar.innerHTML = generateAvatar(senderUser ? senderUser.name : 'ن');
            messageAvatar.style.background = generateColor(senderUser ? senderUser.name : 'ن');
            if (senderUser && isUserVerified(senderUser.username)) {
                messageAvatar.classList.add('verified');
            }
            if (senderUser && userAvatars[senderUser.username]) {
                messageAvatar.style.backgroundImage = `url(${userAvatars[senderUser.username]})`;
                messageAvatar.innerHTML = '';
                messageAvatar.style.backgroundSize = 'cover';
                messageAvatar.style.backgroundPosition = 'center';
            }
        } else if (!isGroup && !isSent) {
            if (selectedUser) {
                loadUserAvatar(selectedUser.username, messageAvatar);
            }
            if (isUserVerified(selectedUser ? selectedUser.username : '')) {
                messageAvatar.classList.add('verified');
            }
        } else {
            loadUserAvatar(currentUserData.username, messageAvatar);
        }
        
        if (senderUser) {
            messageAvatar.addEventListener('click', () => {
                showUserProfile(senderUser);
            });
        }
        
        const messageWrapper = document.createElement('div');
        messageWrapper.className = 'message-wrapper';
        
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message');
        messageDiv.dataset.messageId = message.id || generateId();
        
        const time = new Date(message.timestamp || Date.now());
        const timeString = `${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`;
        
        let messageContent = '';
        
        if ((isGroup && !isSent) || (!isGroup && !isSent && selectedUser)) {
            const displayName = isGroup ? (senderUser ? senderUser.name : senderUsername) : selectedUser.name;
            const isOwner = isUserOwner(senderUsername);
            messageContent += `<div class="message-sender">${sanitizeInput(displayName)}`;
            if (isUserVerified(senderUsername)) {
                messageContent += ` <i class="fas fa-check-circle" style="color: var(--gold);"></i>`;
            }
            if (isOwner) {
                messageContent += ` 👑`;
            }
            messageContent += `</div>`;
        }
        
        // پاسخ به پیام
        if (message.replyTo) {
            const repliedUser = getUserByUsername(message.replyTo.senderUsername);
            messageContent += `
                <div style="
                    background: rgba(212, 168, 83, 0.1);
                    padding: 6px 10px;
                    border-radius: 6px;
                    margin-bottom: 6px;
                    border-right: 3px solid var(--gold);
                    font-size: 0.8rem;
                ">
                    <div style="color: var(--gold); font-weight: 600;">
                        ${repliedUser ? repliedUser.name : message.replyTo.senderUsername}
                    </div>
                    <div style="color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${sanitizeInput(message.replyTo.text || 'پیام رسانه‌ای')}
                    </div>
                </div>
            `;
        }
        
        if (message.text) {
            messageContent += `<div class="message-content">${sanitizeInput(message.text)}</div>`;
        }
        
        if (message.media) {
            if (message.media.type === 'image') {
                messageContent += `<img src="${message.media.url}" class="message-media" alt="تصویر">`;
            } else if (message.media.type === 'video') {
                messageContent += `<video src="${message.media.url}" class="message-media" controls></video>`;
            } else if (message.media.type === 'audio') {
                messageContent += `
                    <div class="message-audio">
                        <audio src="${message.media.url}" class="audio-player" controls></audio>
                    </div>
                `;
            } else if (message.media.type === 'file') {
                messageContent += `
                    <div class="message-file">
                        <div class="file-icon">
                            <i class="fas fa-file"></i>
                        </div>
                        <div class="file-info">
                            <div class="file-name">${sanitizeInput(message.media.name)}</div>
                            <div class="file-size">${formatFileSize(message.media.size)}</div>
                        </div>
                        <button class="download-btn" data-url="${message.media.url}" data-name="${message.media.name}">
                            <i class="fas fa-download"></i>
                        </button>
                    </div>
                `;
            }
        }
        
        messageContent += `<div class="message-time">${timeString}</div>`;
        
        // وضعیت دیده شدن
        if (isSent) {
            messageContent += `
                <span class="message-status">
                    <i class="fas fa-check"></i>
                </span>
            `;
        }
        
        messageDiv.innerHTML = messageContent;
        
        // رویدادهای مدیا
        const mediaElements = messageDiv.querySelectorAll('.message-media');
        mediaElements.forEach(media => {
            media.addEventListener('click', () => {
                if (media.tagName === 'IMG') {
                    modalImage.src = media.src;
                    modalImage.style.display = 'block';
                    modalVideo.style.display = 'none';
                    mediaModal.style.display = 'flex';
                } else if (media.tagName === 'VIDEO') {
                    modalVideo.src = media.src;
                    modalVideo.style.display = 'block';
                    modalImage.style.display = 'none';
                    mediaModal.style.display = 'flex';
                }
            });
        });
        
        const downloadBtns = messageDiv.querySelectorAll('.download-btn');
        downloadBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                const url = this.getAttribute('data-url');
                const name = this.getAttribute('data-name');
                const a = document.createElement('a');
                a.href = url;
                a.download = name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            });
        });
        
        // اکشن‌های پیام (پاسخ، ویرایش، حذف)
        const actionsWrapper = document.createElement('div');
        actionsWrapper.className = 'message-actions-wrapper';
        actionsWrapper.innerHTML = `
            <button class="message-action-btn reply" title="پاسخ به پیام">
                <i class="fas fa-reply"></i>
            </button>
            ${isSent ? `
                <button class="message-action-btn edit" title="ویرایش پیام">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="message-action-btn delete" title="حذف پیام">
                    <i class="fas fa-trash"></i>
                </button>
            ` : ''}
        `;
        
        actionsWrapper.querySelector('.reply')?.addEventListener('click', () => {
            replyToMessage = message;
            replySender.textContent = senderUser ? senderUser.name : senderUsername;
            replyText.textContent = message.text || 'پیام رسانه‌ای';
            replyPreview.style.display = 'flex';
            messageInput.focus();
        });
        
        actionsWrapper.querySelector('.edit')?.addEventListener('click', () => {
            editingMessage = message;
            messageInput.value = message.text || '';
            messageInput.focus();
            sendButton.innerHTML = '<i class="fas fa-save"></i>';
        });
        
        actionsWrapper.querySelector('.delete')?.addEventListener('click', () => {
            if (confirm('آیا مطمئن هستید که می‌خواهید این پیام را حذف کنید؟')) {
                deleteMessage(message.id, isGroup);
            }
        });
        
        messageWrapper.appendChild(messageDiv);
        messageWrapper.appendChild(actionsWrapper);
        
        if (isSent) {
            messageContainer.appendChild(messageWrapper);
            messageContainer.appendChild(messageAvatar);
        } else {
            messageContainer.appendChild(messageAvatar);
            messageContainer.appendChild(messageWrapper);
        }
        
        chatMessages.appendChild(messageContainer);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        if (saveToStorage) {
            saveMessage(message, isGroup);
        }
    }

    function deleteMessage(messageId, isGroup) {
        let chatKey = '';
        if (isGroup && selectedGroup) {
            chatKey = getGroupChatKey(selectedGroup.id);
        } else if (!isGroup && selectedUser) {
            chatKey = getChatKey(currentUserData.username, selectedUser.username);
        } else {
            return;
        }
        
        let messages = JSON.parse(localStorage.getItem(chatKey)) || [];
        messages = messages.filter(m => m.id !== messageId);
        localStorage.setItem(chatKey, JSON.stringify(messages));
        
        // حذف از نمایش
        const messageElement = document.querySelector(`[data-message-id="${messageId}"]`);
        if (messageElement) {
            messageElement.closest('.message-container').remove();
        }
    }

    function editMessage(messageId, newText, isGroup) {
        let chatKey = '';
        if (isGroup && selectedGroup) {
            chatKey = getGroupChatKey(selectedGroup.id);
        } else if (!isGroup && selectedUser) {
            chatKey = getChatKey(currentUserData.username, selectedUser.username);
        } else {
            return;
        }
        
        let messages = JSON.parse(localStorage.getItem(chatKey)) || [];
        const index = messages.findIndex(m => m.id === messageId);
        if (index !== -1) {
            messages[index].text = newText;
            localStorage.setItem(chatKey, JSON.stringify(messages));
            loadChatMessages(isGroup);
        }
    }

    function clearMediaPreview() {
        mediaPreview.style.display = 'none';
        previewImage.src = '';
        previewImage.style.display = 'none';
        previewVideo.src = '';
        previewVideo.style.display = 'none';
        currentMediaFile = null;
        currentMediaType = null;
    }

    function sendMessageHandler() {
        const messageText = messageInput.value.trim();
        
        if ((!messageText && !currentMediaFile) || (!selectedUser && !selectedGroup)) {
            if (!selectedUser && !selectedGroup) {
                alert('لطفا ابتدا کاربری یا گروهی را از لیست انتخاب کنید');
            }
            return;
        }
        
        const isGroup = !!selectedGroup;
        const message = {
            id: generateId(),
            text: messageText,
            senderName: currentUserData.name,
            senderUsername: currentUserData.username,
            timestamp: new Date().toISOString()
        };
        
        if (replyToMessage) {
            message.replyTo = {
                senderUsername: replyToMessage.senderUsername,
                text: replyToMessage.text || 'پیام رسانه‌ای'
            };
            replyToMessage = null;
            replyPreview.style.display = 'none';
        }
        
        if (currentMediaFile) {
            message.media = {
                type: currentMediaType,
                url: currentMediaFile,
                name: currentMediaType === 'file' ? 'فایل ارسالی' : '',
                size: 0
            };
        }
        
        addMessageToChat(message, true, true, isGroup);
        messageInput.value = '';
        clearMediaPreview();
        
        if (editingMessage) {
            editingMessage = null;
            sendButton.innerHTML = '<i class="fas fa-paper-plane"></i>';
        }
    }

    // =============================================
    // ایجاد گروه
    // =============================================
    function openGroupModal() {
        groupModal.style.display = 'flex';
        groupName.value = '';
        groupMembersSelect.innerHTML = '';
        
        users.forEach(user => {
            if (user.username !== currentUserData.username && !isUserBanned(user.username)) {
                const item = document.createElement('div');
                item.className = 'group-member-item';
                item.innerHTML = `
                    <input type="checkbox" value="${user.username}">
                    <div class="member-avatar" style="background: ${generateColor(user.name)};">${generateAvatar(user.name)}</div>
                    <span class="member-name">${sanitizeInput(user.name)}</span>
                `;
                groupMembersSelect.appendChild(item);
            }
        });
    }

    function createGroup() {
        const name = groupName.value.trim();
        if (!name) {
            alert('لطفا نام گروه را وارد کنید');
            return;
        }
        
        const selectedMembers = [];
        groupMembersSelect.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
            selectedMembers.push(cb.value);
        });
        
        if (selectedMembers.length < 1) {
            alert('لطفا حداقل یک عضو انتخاب کنید');
            return;
        }
        
        const group = {
            id: generateId(),
            name: name,
            admin: currentUserData.username,
            members: [currentUserData.username, ...selectedMembers],
            createdAt: new Date().toISOString()
        };
        
        groups.push(group);
        localStorage.setItem('groups', JSON.stringify(groups));
        
        groupModal.style.display = 'none';
        loadUsersList();
        selectGroup(group);
        
        alert(`گروه "${name}" با موفقیت ایجاد شد!`);
    }

    // =============================================
    // ایموجی و استیکر
    // =============================================
    function toggleEmojiPanel() {
        if (emojiPanel.style.display === 'flex') {
            emojiPanel.style.display = 'none';
        } else {
            emojiPanel.style.display = 'flex';
            loadEmojis();
        }
    }

    function loadEmojis() {
        emojiGrid.innerHTML = '';
        emojis.forEach(emoji => {
            const btn = document.createElement('button');
            btn.className = 'emoji-item';
            btn.textContent = emoji;
            btn.addEventListener('click', () => {
                messageInput.value += emoji;
                messageInput.focus();
            });
            emojiGrid.appendChild(btn);
        });
        
        stickerGrid.innerHTML = '';
        stickers.forEach(sticker => {
            const btn = document.createElement('button');
            btn.className = 'sticker-item';
            btn.textContent = sticker;
            btn.addEventListener('click', () => {
                messageInput.value += sticker;
                messageInput.focus();
            });
            stickerGrid.appendChild(btn);
        });
    }

    // =============================================
    // ورود و خروج
    // =============================================
    async function loginUser(user) {
        if (!user || !user.username) {
            showError('خطا در اطلاعات کاربر');
            return;
        }
        
        currentUserData = user;
        
        if (!onlineUsers.includes(user.username)) {
            onlineUsers.push(user.username);
            localStorage.setItem('onlineUsers', JSON.stringify(onlineUsers));
        }
        
        if (userProfiles[user.username]) {
            userProfiles[user.username].lastSeen = new Date().toISOString();
            localStorage.setItem('userProfiles', JSON.stringify(userProfiles));
        }
        
        loadUserAvatar(user.username, userAvatar);
        
        authContainer.style.display = 'none';
        chatContainer.style.display = 'flex';
        messageInput.focus();
        
        updateLoginAttempts(user.username, true);
        updateVerifiedDisplay();
        loadUsersList();
        loadProfileData();
        
        setTheme(currentTheme);
        startMessagePolling();
        
        // چک کردن وضعیت تایپ
        setInterval(checkTypingStatus, 1000);
    }

    function showError(message) {
        safeInnerHTML(errorMessage, message);
        errorMessage.style.display = 'block';
        setTimeout(() => {
            errorMessage.style.display = 'none';
        }, 5000);
    }

    // =============================================
    // رویدادهای فرم ورود
    // =============================================
    switchLink.addEventListener('click', function() {
        isLoginMode = !isLoginMode;
        
        if (isLoginMode) {
            safeInnerHTML(authTitle, 'ورود به حساب');
            safeInnerHTML(authButton, 'ورود');
            safeInnerHTML(switchText, 'حساب ندارید؟');
            safeInnerHTML(switchLink, 'ثبت نام');
            nameField.style.display = 'none';
        } else {
            safeInnerHTML(authTitle, 'ایجاد حساب کاربری');
            safeInnerHTML(authButton, 'ثبت نام');
            safeInnerHTML(switchText, 'حساب دارید؟');
            safeInnerHTML(switchLink, 'ورود');
            nameField.style.display = 'flex';
        }
        errorMessage.style.display = 'none';
    });

    authForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = sanitizeInput(document.getElementById('username').value.trim());
        const password = document.getElementById('password').value.trim();
        const name = sanitizeInput(document.getElementById('name').value.trim());
        
        if (!username || !password) {
            showError('لطفا تمام فیلدها را پر کنید');
            return;
        }
        
        if (!isLoginMode && !name) {
            showError('لطفا نام خود را وارد کنید');
            return;
        }
        
        if (!isValidUsername(username)) {
            showError('نام کاربری باید بین ۳ تا ۲۰ کاراکتر و فقط شامل حروف انگلیسی، اعداد و زیرخط باشد');
            return;
        }
        
        if (!isLoginMode && !isValidName(name)) {
            showError('نام باید بین ۲ تا ۳۰ کاراکتر و فقط شامل حروف فارسی باشد');
            return;
        }
        
        if (!isValidPassword(password)) {
            showError('کلمه عبور باید حداقل ۶ کاراکتر باشد');
            return;
        }
        
        if (isUserBanned(username)) {
            showError('این حساب کاربری مسدود شده است');
            return;
        }
        
        if (isLoginMode) {
            const user = users.find(u => u.username === username);
            if (user) {
                try {
                    checkLoginAttempts(username);
                } catch (error) {
                    showError(error.message);
                    return;
                }
                
                const isPasswordValid = await verifyPassword(password, user.password);
                if (isPasswordValid) {
                    await loginUser(user);
                } else {
                    updateLoginAttempts(username, false);
                    showError('نام کاربری یا کلمه عبور نادرست است');
                }
            } else {
                updateLoginAttempts(username, false);
                showError('نام کاربری یا کلمه عبور نادرست است');
            }
        } else {
            if (users.find(u => u.username === username)) {
                showError('این نام کاربری قبلا استفاده شده است');
                return;
            }
            
            const hashedPassword = await hashPassword(password);
            const newUser = {
                id: Date.now().toString(),
                name: name,
                username: username,
                password: hashedPassword,
                isAdmin: false
            };
            
            users.push(newUser);
            userProfiles[username] = {
                bio: 'عضو جدید NJR',
                lastSeen: new Date().toISOString()
            };
            
            localStorage.setItem('chatUsers', JSON.stringify(users));
            localStorage.setItem('userProfiles', JSON.stringify(userProfiles));
            await loginUser(newUser);
        }
    });

    // =============================================
    // رویدادهای چت
    // =============================================
    sendButton.addEventListener('click', sendMessageHandler);
    
    messageInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendButton.click();
        }
    });
    
    messageInput.addEventListener('input', function() {
        sendTypingStatus();
    });

    usersTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            usersTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            activeTab = this.getAttribute('data-tab');
            
            // اضافه کردن دکمه ایجاد گروه در تب گروه‌ها
            if (activeTab === 'groups') {
                // ایجاد دکمه اگر وجود نداشت
                if (!document.getElementById('createGroupBtnInTab')) {
                    const createBtn = document.createElement('button');
                    createBtn.id = 'createGroupBtnInTab';
                    createBtn.className = 'header-btn';
                    createBtn.innerHTML = '<i class="fas fa-plus-circle"></i>';
                    createBtn.title = 'ایجاد گروه جدید';
                    createBtn.style.cssText = `
                        position: absolute;
                        left: 20px;
                        top: 50%;
                        transform: translateY(-50%);
                        color: var(--gold);
                    `;
                    const header = document.querySelector('.users-header');
                    header.style.position = 'relative';
                    header.appendChild(createBtn);
                    createBtn.addEventListener('click', openGroupModal);
                }
                document.getElementById('createGroupBtnInTab').style.display = 'flex';
            } else {
                const btn = document.getElementById('createGroupBtnInTab');
                if (btn) btn.style.display = 'none';
            }
            
            loadUsersList();
        });
    });

    userSearch.addEventListener('input', function() {
        searchQuery = this.value.trim();
        loadUsersList();
    });

    // =============================================
    // رویدادهای پروفایل
    // =============================================
    headerAvatar.addEventListener('click', function() {
        if (currentUserData) {
            loadProfileData();
            profileModal.style.display = 'flex';
        }
    });

    profileBtnFromHeader.addEventListener('click', function() {
        if (currentUserData) {
            loadProfileData();
            profileModal.style.display = 'flex';
        }
    });

    closeProfile.addEventListener('click', function() {
        profileModal.style.display = 'none';
        editProfileForm.style.display = 'none';
        editProfileBtn.style.display = 'flex';
    });

    profileModal.addEventListener('click', function(e) {
        if (e.target === profileModal) {
            profileModal.style.display = 'none';
            editProfileForm.style.display = 'none';
            editProfileBtn.style.display = 'flex';
        }
    });

    editProfileBtn.addEventListener('click', function() {
        editProfileForm.style.display = 'flex';
        this.style.display = 'none';
    });

    saveProfileBtn.addEventListener('click', function() {
        const newName = editName.value.trim();
        const newBio = editBio.value.trim();
        
        if (!newName) {
            alert('لطفا نام خود را وارد کنید');
            return;
        }
        
        if (!isValidName(newName)) {
            alert('نام باید بین ۲ تا ۳۰ کاراکتر و فقط شامل حروف فارسی باشد');
            return;
        }
        
        currentUserData.name = newName;
        userProfiles[currentUserData.username].bio = newBio;
        
        const userIndex = users.findIndex(u => u.username === currentUserData.username);
        if (userIndex !== -1) {
            users[userIndex].name = newName;
        }
        
        localStorage.setItem('chatUsers', JSON.stringify(users));
        localStorage.setItem('userProfiles', JSON.stringify(userProfiles));
        
        loadProfileData();
        loadUsersList();
        if (selectedUser && selectedUser.username === currentUserData.username) {
            updateChatHeader(selectedUser, false);
        }
        
        editProfileForm.style.display = 'none';
        editProfileBtn.style.display = 'flex';
        
        alert('پروفایل با موفقیت به‌روزرسانی شد');
    });

    cancelEditBtn.addEventListener('click', function() {
        editProfileForm.style.display = 'none';
        editProfileBtn.style.display = 'flex';
        loadProfileData();
    });

    // =============================================
    // رویدادهای آواتار
    // =============================================
    changeAvatarBtn.addEventListener('click', function() {
        avatarUpload.click();
    });

    avatarUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            try {
                validateImageFile(file);
            } catch (error) {
                alert(error.message);
                avatarUpload.value = '';
                return;
            }
            
            const reader = new FileReader();
            reader.onload = function(event) {
                const imageUrl = event.target.result;
                userAvatars[currentUserData.username] = imageUrl;
                localStorage.setItem('userAvatars', JSON.stringify(userAvatars));
                
                loadUserAvatar(currentUserData.username, userAvatar);
                loadUserAvatar(currentUserData.username, profileAvatar);
                if (selectedUser && selectedUser.username === currentUserData.username) {
                    loadUserAvatar(currentUserData.username, currentChatAvatar);
                }
                loadUsersList();
                
                alert('عکس پروفایل با موفقیت تغییر کرد');
            };
            reader.readAsDataURL(file);
            avatarUpload.value = '';
        }
    });

    removeAvatarBtn.addEventListener('click', function() {
        if (confirm('آیا مطمئن هستید که می‌خواهید عکس پروفایل خود را حذف کنید؟')) {
            delete userAvatars[currentUserData.username];
            localStorage.setItem('userAvatars', JSON.stringify(userAvatars));
            
            loadUserAvatar(currentUserData.username, userAvatar);
            loadUserAvatar(currentUserData.username, profileAvatar);
            if (selectedUser && selectedUser.username === currentUserData.username) {
                loadUserAvatar(currentUserData.username, currentChatAvatar);
            }
            loadUsersList();
            
            alert('عکس پروفایل با موفقیت حذف شد');
        }
    });

    // =============================================
    // رویدادهای ارسال مدیا
    // =============================================
    imageBtn.addEventListener('click', function() { imageUpload.click(); });
    videoBtn.addEventListener('click', function() { videoUpload.click(); });
    audioBtn.addEventListener('click', function() { audioUpload.click(); });
    fileBtn.addEventListener('click', function() { fileUpload.click(); });

    imageUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            try {
                validateMediaFile(file, 'image');
            } catch (error) {
                alert(error.message);
                this.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = function(event) {
                previewImage.src = event.target.result;
                previewImage.style.display = 'block';
                previewVideo.style.display = 'none';
                mediaPreview.style.display = 'block';
                currentMediaFile = event.target.result;
                currentMediaType = 'image';
            };
            reader.readAsDataURL(file);
            this.value = '';
        }
    });

    videoUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            try {
                validateMediaFile(file, 'video');
            } catch (error) {
                alert(error.message);
                this.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = function(event) {
                previewVideo.src = event.target.result;
                previewVideo.style.display = 'block';
                previewImage.style.display = 'none';
                mediaPreview.style.display = 'block';
                currentMediaFile = event.target.result;
                currentMediaType = 'video';
            };
            reader.readAsDataURL(file);
            this.value = '';
        }
    });

    audioUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            try {
                validateMediaFile(file, 'audio');
            } catch (error) {
                alert(error.message);
                this.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = function(event) {
                currentMediaFile = event.target.result;
                currentMediaType = 'audio';
                sendMessageHandler();
            };
            reader.readAsDataURL(file);
            this.value = '';
        }
    });

    fileUpload.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            try {
                validateMediaFile(file, 'file');
            } catch (error) {
                alert(error.message);
                this.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = function(event) {
                currentMediaFile = event.target.result;
                currentMediaType = 'file';
                sendMessageHandler();
            };
            reader.readAsDataURL(file);
            this.value = '';
        }
    });

    removePreview.addEventListener('click', function() {
        clearMediaPreview();
    });

    // =============================================
    // رویدادهای ایموجی
    // =============================================
    emojiBtn.addEventListener('click', toggleEmojiPanel);

    emojiTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            emojiTabs.forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            const tabName = this.getAttribute('data-emoji-tab');
            if (tabName === 'emojis') {
                emojiGrid.style.display = 'grid';
                stickerGrid.style.display = 'none';
            } else {
                emojiGrid.style.display = 'none';
                stickerGrid.style.display = 'grid';
            }
        });
    });

    // =============================================
    // رویدادهای پاسخ به پیام
    // =============================================
    replyClose.addEventListener('click', function() {
        replyToMessage = null;
        replyPreview.style.display = 'none';
    });

    // =============================================
    // رویدادهای تم
    // =============================================
    themeToggle.addEventListener('click', toggleTheme);

    // =============================================
    // رویدادهای گروه
    // =============================================
    createGroupBtn.addEventListener('click', createGroup);
    cancelGroupBtn.addEventListener('click', function() {
        groupModal.style.display = 'none';
    });
    groupModal.addEventListener('click', function(e) {
        if (e.target === groupModal) {
            groupModal.style.display = 'none';
        }
    });

    // =============================================
    // رویدادهای مدیا
    // =============================================
    closeMediaModal.addEventListener('click', function() {
        mediaModal.style.display = 'none';
    });

    mediaModal.addEventListener('click', function(e) {
        if (e.target === mediaModal) {
            mediaModal.style.display = 'none';
        }
    });

    // =============================================
    // خروج
    // =============================================
    logoutButton.addEventListener('click', function() {
        onlineUsers = onlineUsers.filter(u => u !== currentUserData.username);
        localStorage.setItem('onlineUsers', JSON.stringify(onlineUsers));
        
        stopMessagePolling();
        
        currentUserData = null;
        selectedUser = null;
        selectedGroup = null;
        chatContainer.style.display = 'none';
        authContainer.style.display = 'block';
        
        authForm.reset();
        
        chatMessages.innerHTML = `
            <div class="welcome-message">
                <i class="fas fa-comments"></i>
                <h3>به NJR خوش آمدید</h3>
                <p>کاربری را از لیست سمت چپ انتخاب کنید</p>
            </div>
        `;
        chatTitle.style.display = 'block';
        currentChatInfo.style.display = 'none';
    });

    // =============================================
    // آپدیت آنلاین بودن
    // =============================================
    setInterval(() => {
        if (!currentUserData) return;
        
        users.forEach(user => {
            if (user.username !== currentUserData.username && !isUserBanned(user.username)) {
                if (Math.random() > 0.7) {
                    if (!onlineUsers.includes(user.username)) {
                        onlineUsers.push(user.username);
                    }
                } else if (Math.random() > 0.9) {
                    onlineUsers = onlineUsers.filter(u => u !== user.username);
                }
            }
        });
        
        localStorage.setItem('onlineUsers', JSON.stringify(onlineUsers));
        loadUsersList();
        
        if (selectedUser) {
            safeInnerHTML(currentChatStatus, isUserOnline(selectedUser.username) ? 'آنلاین' : 'آفلاین');
            currentChatStatus.style.color = isUserOnline(selectedUser.username) ? '#2ecc71' : '#666666';
        }
    }, 10000);

    // =============================================
    // مقداردهی اولیه
    // =============================================
    initializeUsers();

    console.log('🚀 NJR پیامرسان');
    console.log('👑 ساخته شده توسط SADRA');
    console.log('✨ نسخه 3.0 - تمام قابلیت‌های جدید');
    console.log('📨 سیستم دریافت خودکار پیام فعال شد');
    console.log('💬 چت گروهی فعال شد');
    console.log('🎨 تم شب/روز فعال شد');
    console.log('📝 پاسخ، ویرایش و حذف پیام فعال شد');
    console.log('😊 ایموجی و استیکر فعال شد');
});