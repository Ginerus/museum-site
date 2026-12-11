
/* Museum Space — интерактивность сайта */

let currentImages = [];
let currentIndex = 0;
let touchStartX = 0;
let touchEndX = 0;
let lastFocusedElement = null;
let previousBodyOverflow = '';

/* ---------- МОДАЛЬНОЕ ОКНО ГАЛЕРЕИ ---------- */
function isModalOpen() {
    const modal = document.getElementById('imgModal');
    return !!modal && modal.style.display === 'flex';
}

function openModal(img) {
    const modal = document.getElementById('imgModal');
    const modalImg = document.getElementById('modalImg');

    if (!modal || !modalImg || !img) return;

    const gallery = document.querySelector('.gallery');
    currentImages = gallery
        ? Array.from(gallery.querySelectorAll('img'))
        : [img];

    currentIndex = currentImages.indexOf(img);
    if (currentIndex < 0) {
        currentImages.push(img);
        currentIndex = currentImages.length - 1;
    }

    lastFocusedElement = document.activeElement;
    previousBodyOverflow = document.body.style.overflow;

    modal.style.display = 'flex';
    modal.setAttribute('aria-hidden', 'false');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Просмотр скриншотов Museum Space');
    modal.setAttribute('tabindex', '-1');
    document.body.style.overflow = 'hidden';

    showImage(currentIndex);

    const closeButton = modal.querySelector('.close');
    if (closeButton) closeButton.focus();
    else modal.focus();
}

function showImage(index) {
    const modalImg = document.getElementById('modalImg');
    if (!modalImg || currentImages.length === 0) return;

    currentIndex = (index + currentImages.length) % currentImages.length;

    const image = currentImages[currentIndex];
    modalImg.src = image.currentSrc || image.src;
    modalImg.alt = image.alt || 'Увеличенный скриншот Museum Space';

    preloadAdjacentImages();
}

function preloadAdjacentImages() {
    if (currentImages.length < 2) return;

    const next = currentImages[(currentIndex + 1) % currentImages.length];
    const previous = currentImages[(currentIndex - 1 + currentImages.length) % currentImages.length];

    [next, previous].forEach(function (image) {
        if (!image) return;
        const preload = new Image();
        preload.src = image.currentSrc || image.src;
    });
}

function nextImage() {
    showImage(currentIndex + 1);
}

function prevImage() {
    showImage(currentIndex - 1);
}

function closeModal() {
    const modal = document.getElementById('imgModal');
    if (!modal) return;

    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = previousBodyOverflow;

    const modalImg = document.getElementById('modalImg');
    if (modalImg) {
        modalImg.removeAttribute('src');
        modalImg.style.transform = '';
        modalImg.style.transition = '';
    }

    currentImages = [];
    currentIndex = 0;

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
    }
    lastFocusedElement = null;
}

/* ---------- КЛАВИАТУРА И ЗАКРЫТИЕ ПО ФОНУ ---------- */
function initializeModal() {
    const modal = document.getElementById('imgModal');
    const modalImg = document.getElementById('modalImg');

    if (!modal || !modalImg) return;

    modal.setAttribute('aria-hidden', 'true');

    // Делаем существующий крестик доступным с клавиатуры и для скринридеров.
    const closeButton = modal.querySelector('.close');
    if (closeButton) {
        closeButton.setAttribute('role', 'button');
        closeButton.setAttribute('tabindex', '0');
        closeButton.setAttribute('aria-label', 'Закрыть просмотр изображений');
    }

    modal.addEventListener('click', function (event) {
        if (event.target === modal) closeModal();
    });

    if (closeButton) {
        closeButton.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                closeModal();
            }
        });
    }

    document.addEventListener('keydown', function (event) {
        if (!isModalOpen()) return;

        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            prevImage();
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            nextImage();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            closeModal();
        } else if (event.key === 'Tab') {
            keepFocusInsideModal(event, modal);
        }
    });
}

function keepFocusInsideModal(event, modal) {
    const focusableElements = Array.from(
        modal.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
    ).filter(function (element) {
        return element.getClientRects().length > 0;
    });

    if (focusableElements.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && (document.activeElement === firstElement || document.activeElement === modal)) {
        event.preventDefault();
        lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
    }
}

/* ---------- СВАЙПЫ НА СЕНСОРНЫХ ЭКРАНАХ ---------- */
function initializeSwipe() {
    const modal = document.getElementById('imgModal');
    const modalImg = document.getElementById('modalImg');

    if (!modal || !modalImg) return;

    modal.addEventListener('touchstart', function (event) {
        if (!event.changedTouches.length || !isModalOpen()) return;
        touchStartX = event.changedTouches[0].screenX;
        touchEndX = touchStartX;
    }, { passive: true });

    modal.addEventListener('touchmove', function (event) {
        if (!event.changedTouches.length || !isModalOpen()) return;

        touchEndX = event.changedTouches[0].screenX;
        const deltaX = touchEndX - touchStartX;

        if (Math.abs(deltaX) > 10) {
            modalImg.style.transform = `translateX(${deltaX * 0.3}px)`;
            modalImg.style.transition = 'none';
        }
    }, { passive: true });

    modal.addEventListener('touchend', function (event) {
        if (!event.changedTouches.length || !isModalOpen()) return;

        touchEndX = event.changedTouches[0].screenX;
        const deltaX = touchEndX - touchStartX;

        resetSwipePosition();

        if (Math.abs(deltaX) > 50) {
            if (deltaX < 0) nextImage();
            else prevImage();
        }
    }, { passive: true });

    modal.addEventListener('touchcancel', resetSwipePosition, { passive: true });

    function resetSwipePosition() {
        modalImg.style.transform = 'translateX(0)';
        modalImg.style.transition = 'transform 0.3s ease';
        touchStartX = 0;
        touchEndX = 0;
    }
}

/* ---------- РАСКРЫТИЕ ГАЛЕРЕИ ---------- */
function initializeGallery() {
    const gallery = document.querySelector('.gallery');
    const button = document.getElementById('toggleGalleryBtn');
    const hiddenCount = document.getElementById('hiddenCount');

    if (!gallery) return;

    const images = Array.from(gallery.querySelectorAll('img'));
    const visibleCount = 3;

    if (!button || images.length <= visibleCount) {
        if (button) button.style.display = 'none';
        return;
    }

    const hiddenTotal = images.length - visibleCount;
    let isExpanded = false;

    images.forEach(function (image, index) {
        image.classList.toggle('hidden-gallery-item', index >= visibleCount);
    });

    if (hiddenCount) hiddenCount.textContent = hiddenTotal;

    button.style.display = 'inline-block';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', gallery.id || 'galleryContainer');

    button.addEventListener('click', function () {
        isExpanded = !isExpanded;

        images.forEach(function (image, index) {
            if (index >= visibleCount) {
                image.classList.toggle('hidden-gallery-item', !isExpanded);
            }
        });

        button.setAttribute('aria-expanded', String(isExpanded));
        button.textContent = isExpanded
            ? 'Скрыть'
            : `Показать все (${hiddenTotal})`;
    });
}

/* ---------- ВЫПАДАЮЩЕЕ МЕНЮ СКАЧИВАНИЯ СЕРВЕРА ---------- */
function initializeServerDropdown() {
    const dropdown = document.getElementById('serverDropdown');
    if (!dropdown) return;

    const button = dropdown.querySelector('.btn.server');
    if (!button) return;

    const mobileQuery = window.matchMedia('(max-width: 768px)');

    function setDropdownOpen(isOpen) {
        dropdown.classList.toggle('open', isOpen);
        button.setAttribute('aria-expanded', String(isOpen));
    }

    button.setAttribute('aria-haspopup', 'true');
    button.setAttribute('aria-expanded', 'false');

    button.addEventListener('click', function (event) {
        // На мобильных меню открывается нажатием. На компьютере также
        // поддерживаем активацию кнопки с клавиатуры.
        if (mobileQuery.matches || event.detail === 0) {
            event.preventDefault();
            setDropdownOpen(!dropdown.classList.contains('open'));
        }
    });

    dropdown.addEventListener('focusin', function () {
        setDropdownOpen(true);
    });

    dropdown.addEventListener('focusout', function (event) {
        if (!dropdown.contains(event.relatedTarget)) {
            setDropdownOpen(false);
        }
    });

    dropdown.querySelectorAll('.dropdown-item').forEach(function (item) {
        item.addEventListener('click', function () {
            setDropdownOpen(false);
        });
    });

    document.addEventListener('click', function (event) {
        if (!dropdown.contains(event.target)) {
            setDropdownOpen(false);
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && dropdown.classList.contains('open')) {
            setDropdownOpen(false);
            button.focus();
        }
    });

    const handleViewportChange = function (event) {
        if (!event.matches) setDropdownOpen(false);
    };

    if (typeof mobileQuery.addEventListener === 'function') {
        mobileQuery.addEventListener('change', handleViewportChange);
    } else if (typeof mobileQuery.addListener === 'function') {
        // Совместимость со старыми версиями Safari.
        mobileQuery.addListener(handleViewportChange);
    }
}


/* ---------- ПЕРЕХОДЫ МЕЖДУ ГЛАВНОЙ И КОНТЕНТОМ ---------- */
function initializeHeroScroll() {
    const hero = document.querySelector('.hero');
    const firstSection = document.querySelector('main > .section');

    if (!hero || !firstSection || !window.matchMedia('(min-width: 769px)').matches) {
        return;
    }

    let isAnimating = false;

    function smoothScrollTo(position) {
        isAnimating = true;

        const prefersReducedMotion =
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        window.scrollTo({
            top: position,
            behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });

        const unlock = () => {
            isAnimating = false;
        };

        if ('onscrollend' in window) {
            window.addEventListener('scrollend', unlock, { once: true });
        } else {
            setTimeout(unlock, 1000);
        }
    }

    function handleWheel(event) {
        if (event.ctrlKey) return;

        if (isAnimating) {
            event.preventDefault();
            return;
        }

        // Прокрутка вниз: переходим к первому разделу.
        if (event.deltaY > 0 && window.scrollY <= 5) {
            event.preventDefault();

            const targetTop =
                firstSection.getBoundingClientRect().top + window.scrollY;

            smoothScrollTo(targetTop);
            return;
        }

        // Прокрутка вверх: если заставка уже появилась,
        // автоматически возвращаемся к её началу.
        if (
            event.deltaY < 0 &&
            window.scrollY > 5 &&
            hero.getBoundingClientRect().bottom > 0
        ) {
            event.preventDefault();
            smoothScrollTo(0);
        }
    }

    window.addEventListener('wheel', handleWheel, { passive: false });
}


/* ---------- ИНИЦИАЛИЗАЦИЯ ---------- */
function initializeSite() {
    initializeModal();
    initializeSwipe();
    initializeGallery();
    initializeServerDropdown();
    initializeHeroScroll();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeSite, { once: true });
} else {
    initializeSite();
}