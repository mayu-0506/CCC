// DOMContentLoaded イベント
document.addEventListener('DOMContentLoaded', function() {
    // スクロールアニメーション（フェードイン効果）
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    // アニメーション対象要素を設定
    const animateElements = document.querySelectorAll('.service-card, .cta-content, .section-title, .section-subtitle, .hero-content');
    animateElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
    
    // サービスセクションのスクロールアニメーション
    const serviceObserver = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                serviceObserver.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    const serviceSections = document.querySelectorAll('.service-section');
    serviceSections.forEach(section => {
        serviceObserver.observe(section);
    });
    
    // セクション境界アニメーション
    const sectionObserver = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    });
    
    const sections = document.querySelectorAll('section');
    sections.forEach(section => {
        sectionObserver.observe(section);
    });
    
    // スクロール時のヘッダー変化
    let lastScrollTop = 0;
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        
        lastScrollTop = scrollTop;
    });
    // モバイルメニューの制御
    const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (mobileMenuToggle) {
        mobileMenuToggle.addEventListener('click', function() {
            navMenu.classList.toggle('active');
            
            // ハンバーガーメニューのアニメーション
            const spans = mobileMenuToggle.querySelectorAll('span');
            if (navMenu.classList.contains('active')) {
                spans[0].style.transform = 'rotate(45deg) translate(5px, 5px)';
                spans[1].style.opacity = '0';
                spans[2].style.transform = 'rotate(-45deg) translate(7px, -6px)';
            } else {
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            }
        });
        
        // メニューリンクをクリックしたらメニューを閉じる
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                const spans = mobileMenuToggle.querySelectorAll('span');
                spans[0].style.transform = 'none';
                spans[1].style.opacity = '1';
                spans[2].style.transform = 'none';
            });
        });
    }
    
    // スムーススクロール
    const smoothScrollLinks = document.querySelectorAll('a[href^="#"]');
    smoothScrollLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetElement.offsetTop - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
    
    // お問い合わせフォームのバリデーション
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // フォームデータを取得
            const formData = new FormData(this);
            const data = {};
            
            for (let [key, value] of formData.entries()) {
                data[key] = value;
            }
            
            // バリデーション
            const errors = validateForm(data);
            
            if (Object.keys(errors).length === 0) {
                // エラーがない場合
                showSuccessMessage();
                this.reset();
            } else {
                // エラーがある場合
                showErrors(errors);
            }
        });
    }
    
    // フォームバリデーション関数
    function validateForm(data) {
        const errors = {};
        
        // 会社名
        if (!data.company || data.company.trim() === '') {
            errors.company = '会社名を入力してください';
        }
        
        // お名前（姓）
        if (!data.lastName || data.lastName.trim() === '') {
            errors.lastName = 'お名前（姓）を入力してください';
        }
        
        // お名前（名）
        if (!data.firstName || data.firstName.trim() === '') {
            errors.firstName = 'お名前（名）を入力してください';
        }
        
        // メールアドレス
        if (!data.email || data.email.trim() === '') {
            errors.email = 'メールアドレスを入力してください';
        } else if (!isValidEmail(data.email)) {
            errors.email = '正しいメールアドレスを入力してください';
        }
        
        // サービス
        if (!data.service || data.service === '') {
            errors.service = 'ご興味のあるサービスを選択してください';
        }
        
        // お問い合わせ内容
        if (!data.message || data.message.trim() === '') {
            errors.message = 'お問い合わせ内容を入力してください';
        }
        
        // プライバシーポリシー
        if (!data.privacy) {
            errors.privacy = 'プライバシーポリシーに同意してください';
        }
        
        return errors;
    }
    
    // メールアドレスの検証
    function isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    // エラー表示
    function showErrors(errors) {
        // 既存のエラーメッセージを削除
        const existingErrors = document.querySelectorAll('.error-message');
        existingErrors.forEach(error => error.remove());
        
        // エラーメッセージを表示
        for (let field in errors) {
            const input = document.querySelector(`[name="${field}"]`);
            if (input) {
                const errorDiv = document.createElement('div');
                errorDiv.className = 'error-message';
                errorDiv.style.color = '#ef4444';
                errorDiv.style.fontSize = '0.875rem';
                errorDiv.style.marginTop = '0.25rem';
                errorDiv.textContent = errors[field];
                
                if (field === 'privacy') {
                    input.parentElement.parentElement.appendChild(errorDiv);
                } else {
                    input.parentElement.appendChild(errorDiv);
                }
                
                input.style.borderColor = '#ef4444';
            }
        }
        
        // 最初のエラーフィールドにフォーカス
        const firstErrorField = Object.keys(errors)[0];
        const firstErrorInput = document.querySelector(`[name="${firstErrorField}"]`);
        if (firstErrorInput) {
            firstErrorInput.focus();
        }
    }
    
    // 成功メッセージ表示
    function showSuccessMessage() {
        const successMessage = document.createElement('div');
        successMessage.className = 'success-message';
        successMessage.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background-color: #2c3e50;
            color: white;
            padding: 2rem 3rem;
            border: 1px solid #e0e0e0;
            z-index: 9999;
            text-align: center;
            font-family: 'Source Sans Pro', sans-serif;
        `;
        successMessage.innerHTML = `
            <h3 style="margin-bottom: 0.5rem; font-size: 1.25rem; font-family: 'Playfair Display', serif;">送信完了</h3>
            <p style="line-height: 1.6;">お問い合わせありがとうございます。<br>担当者より2営業日以内にご連絡させていただきます。</p>
        `;
        
        document.body.appendChild(successMessage);
        
        // アニメーション付きで表示
        successMessage.style.opacity = '0';
        successMessage.style.transform = 'translate(-50%, -50%) scale(0.8)';
        successMessage.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        
        setTimeout(() => {
            successMessage.style.opacity = '1';
            successMessage.style.transform = 'translate(-50%, -50%) scale(1)';
        }, 10);
        
        // 3秒後に自動的に削除
        setTimeout(() => {
            successMessage.style.opacity = '0';
            successMessage.style.transform = 'translate(-50%, -50%) scale(0.8)';
            setTimeout(() => {
                successMessage.remove();
            }, 300);
        }, 3000);
    }
    
    // 入力フィールドのエラースタイルをリセット
    const formInputs = document.querySelectorAll('.contact-form input, .contact-form select, .contact-form textarea');
    formInputs.forEach(input => {
        input.addEventListener('input', function() {
            this.style.borderColor = '';
            const errorMessage = this.parentElement.querySelector('.error-message');
            if (errorMessage) {
                errorMessage.remove();
            }
        });
    });
    
    // ページ遷移時のスムーズトランジション
    const pageLinks = document.querySelectorAll('a[href$=".html"]');
    pageLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href && !href.startsWith('#') && !href.startsWith('mailto:') && !href.startsWith('tel:')) {
                e.preventDefault();
                document.body.style.opacity = '0';
                document.body.style.transition = 'opacity 0.4s ease';
                setTimeout(() => {
                    window.location.href = href;
                }, 400);
            }
        });
    });
    
    // ページロード時のフェードイン
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.4s ease';
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});

// ページ離脱時のアニメーション
window.addEventListener('beforeunload', function() {
    document.body.style.opacity = '0';
});