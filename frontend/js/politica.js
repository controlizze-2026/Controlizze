document.addEventListener('DOMContentLoaded', () => {
    const links = document.querySelectorAll('.menu-link');
    const sections = document.querySelectorAll('.text-block');

    // 1. Função para rolar até a seção
    function scrollToSection(targetId) {
        const targetSection = document.querySelector(targetId);
        if (targetSection) {
            const headerOffset = 100; 
            const elementPosition = targetSection.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.scrollY - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        }
    }

    // 2. Verifica se a URL já veio com uma âncora (ex: vindo do footer)
    if (window.location.hash) {
        setTimeout(() => {
            scrollToSection(window.location.hash);
            
            links.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === window.location.hash) {
                    link.classList.add('active');
                }
            });
        }, 100);
    }

    // 3. Rolagem Suave ao clicar no link do menu lateral
    links.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            
            if (targetId.startsWith('#')) {
                e.preventDefault();
                scrollToSection(targetId);
                
                history.pushState(null, null, targetId);
            }
        });
    });

    // 4. Destacar link ativo durante a rolagem (Scroll Spy)
    window.addEventListener('scroll', () => {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            if (window.scrollY >= (sectionTop - 150)) {
                current = section.getAttribute('id');
            }
        });

        links.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href');
            if (href === `#${current}`) {
                link.classList.add('active');
            }
        });
    });
});