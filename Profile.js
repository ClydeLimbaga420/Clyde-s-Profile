function toggleDarkMode() {
    const isDark = document.body.classList.toggle("darkmode");
    const button = document.getElementById("themeButton");

    if (button) {
        button.innerHTML = isDark
            ? '<i class="fas fa-sun"></i>'
            : '<i class="fas fa-moon"></i>';
    }

    localStorage.setItem("darkmode", isDark);

    syncMusicWithTheme();

    if (musicWanted) {
        startMusic();
    }
}

function toggleMenu() {
    const navMenu = document.getElementById("navMenu");

    if (navMenu) {
        navMenu.classList.toggle("active");
    }
}

function safeHref(value) {
    const url = String(value || "").trim();

    if (!url) return "";

    if (/^(https?:|mailto:|tel:)/i.test(url)) return url;
    if (/^(\.{0,2}\/|#)/.test(url)) return url;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^\/\//.test(url)) return url;

    return "";
}

function safeImageSrc(value) {
    const url = String(value || "").trim();

    if (!url) return "";

    if (/^data:image\//i.test(url)) return url;
    if (/^https?:\/\//i.test(url)) return url;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;

    return "";
}

function contentText(value) {
    return typeof value === "string" ? value.trim() : "";
}

function buildPersonCard(person) {
    const href = safeHref(person.url);
    const member = document.createElement(href ? "a" : "div");

    member.className = "team-member";

    if (href) {
        member.href = href;
        member.target = "_blank";
        member.rel = "noopener";
    }

    const avatar = document.createElement("div");
    avatar.className = "team-avatar";

    const imageSrc = safeImageSrc(person.avatarImage);

    if (imageSrc) {
        const image = document.createElement("img");

        image.src = imageSrc;
        image.alt = contentText(person.name) || "Contributor";
        image.loading = "lazy";

        avatar.appendChild(image);
    } else {
        const icon = document.createElement("i");

        icon.className = contentText(person.icon) || "fab fa-github";

        avatar.appendChild(icon);
    }

    const info = document.createElement("div");
    const name = document.createElement("strong");
    const label = document.createElement("span");

    name.textContent = contentText(person.name) || "Unnamed contributor";
    label.textContent = contentText(person.label) || contentText(person.url);

    info.appendChild(name);
    info.appendChild(label);

    member.appendChild(avatar);
    member.appendChild(info);

    return member;
}

let projectPreviewListenerAttached = false;

function closeProjectPreviews(except) {
    document.querySelectorAll(".has-preview.is-preview-open").forEach(card => {
        if (card !== except) {
            card.classList.remove("is-preview-open");
        }
    });
}

function setupProjectPreview(card, project, title) {
    const imageSrc = safeImageSrc(project.image);

    if (!imageSrc) return;

    const preview = document.createElement("div");
    const image = document.createElement("img");
    const caption = document.createElement("span");

    card.classList.add("has-preview");
    card.tabIndex = 0;

    preview.className = "project-preview";
    preview.setAttribute("aria-hidden", "true");

    image.src = imageSrc;
    image.alt = "";
    image.loading = "lazy";

    caption.className = "project-preview-caption";
    caption.textContent = title;

    preview.appendChild(image);
    preview.appendChild(caption);
    card.appendChild(preview);

    function toggle() {
        const open = !card.classList.contains("is-preview-open");

        closeProjectPreviews(card);
        card.classList.toggle("is-preview-open", open);
    }

    card.addEventListener("click", event => {
        if (event.target.closest("a, button")) return;

        toggle();
    });

    card.addEventListener("keydown", event => {
        if (event.target !== card) return;
        if (event.key !== "Enter" && event.key !== " ") return;

        event.preventDefault();
        toggle();
    });

    if (!projectPreviewListenerAttached) {
        projectPreviewListenerAttached = true;

        document.addEventListener("click", event => {
            if (!event.target.closest(".has-preview")) {
                closeProjectPreviews();
            }
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape") closeProjectPreviews();
        });
    }
}

function buildProjectCard(project, peopleById) {
    const isAcademic = project.section === "academic";
    const card = document.createElement("article");

    card.className = isAcademic ? "academic-card" : "project-card";

    const top = document.createElement("div");

    top.className = isAcademic ? "academic-top" : "project-top";

    const iconWrap = document.createElement("div");

    iconWrap.className = isAcademic ? "academic-icon" : "project-icon";

    const icon = document.createElement("i");

    icon.className = contentText(project.icon) || "fas fa-code";

    iconWrap.appendChild(icon);
    top.appendChild(iconWrap);

    const href = safeHref(project.link);
    const status = contentText(project.status);

    if (status) {
        const badge = document.createElement("span");

        badge.className = isAcademic ? "academic-type" : "project-status";
        badge.textContent = status;

        top.appendChild(badge);
    } else if (!isAcademic && href) {
        const cornerLink = document.createElement("a");

        cornerLink.className = "project-link";
        cornerLink.href = href;
        cornerLink.target = "_blank";
        cornerLink.rel = "noopener";
        cornerLink.setAttribute(
            "aria-label",
            "Open " + (contentText(project.title) || "project")
        );
        cornerLink.innerHTML =
            '<i class="fas fa-arrow-up-right-from-square"></i>';

        top.appendChild(cornerLink);
    }

    card.appendChild(top);

    const type = contentText(project.type);

    if (type) {
        const typeElement = document.createElement("p");

        typeElement.className = "project-type";
        typeElement.textContent = type;

        card.appendChild(typeElement);
    }

    const title = document.createElement("h3");

    title.textContent = contentText(project.title) || "Untitled project";

    card.appendChild(title);

    const description = contentText(project.description);

    if (description) {
        const descriptionElement = document.createElement("p");

        if (isAcademic) {
            descriptionElement.className = "academic-description";
        }

        descriptionElement.textContent = description;

        card.appendChild(descriptionElement);
    }

    const tech = Array.isArray(project.tech)
        ? project.tech.map(contentText).filter(Boolean)
        : [];

    if (tech.length) {
        const techList = document.createElement("div");

        techList.className = "tech-list";

        tech.forEach(item => {
            const tag = document.createElement("span");

            tag.textContent = item;

            techList.appendChild(tag);
        });

        card.appendChild(techList);
    }

    if (isAcademic && Array.isArray(project.contributors)) {
        const contributors = project.contributors
            .map(id => peopleById[id])
            .filter(Boolean);

        if (contributors.length) {
            const teamSection = document.createElement("div");
            const teamLabel = document.createElement("small");
            const teamMembers = document.createElement("div");

            teamSection.className = "team-section";
            teamLabel.textContent = "Contributors";
            teamMembers.className = "team-members";

            contributors.forEach(person => {
                teamMembers.appendChild(buildPersonCard(person));
            });

            teamSection.appendChild(teamLabel);
            teamSection.appendChild(teamMembers);
            card.appendChild(teamSection);
        }
    }

    const buttonLabel = contentText(project.linkLabel);

    if (href && buttonLabel) {
        const button = document.createElement("a");
        const buttonIcon = document.createElement("i");

        button.className = "project-button";
        button.href = href;
        button.target = "_blank";
        button.rel = "noopener";

        button.appendChild(document.createTextNode(buttonLabel));

        buttonIcon.className = "fas fa-arrow-right";

        button.appendChild(buttonIcon);

        card.appendChild(button);
    }

    const repoHref = safeHref(project.repo);
    const repoLabel = contentText(project.repoLabel) || "View Repository";

    if (repoHref) {
        const repoBtn = document.createElement("a");
        const repoIcon = document.createElement("i");

        repoBtn.className = "project-button";
        repoBtn.href = repoHref;
        repoBtn.target = "_blank";
        repoBtn.rel = "noopener";

        repoBtn.appendChild(document.createTextNode(repoLabel));

        repoIcon.className = "fab fa-github";

        repoBtn.appendChild(repoIcon);

        card.appendChild(repoBtn);
    }

    setupProjectPreview(card, project, title.textContent);

    return card;
}

const CARDS_PER_PAGE = 6;

function setupGridPagination(grid, cards, key) {
    const existing = document.querySelector(
        '.grid-nav[data-for="' + key + '"]'
    );

    if (existing) existing.remove();

    const totalPages = Math.ceil(cards.length / CARDS_PER_PAGE);

    if (totalPages <= 1) return;

    let page = 0;

    const nav = document.createElement("div");
    const prev = document.createElement("button");
    const status = document.createElement("span");
    const next = document.createElement("button");

    nav.className = "grid-nav";
    nav.dataset.for = key;
    nav.setAttribute("aria-label", "Project pages");

    prev.type = "button";
    prev.className = "grid-nav-button";
    prev.setAttribute("aria-label", "Previous projects");
    prev.innerHTML = '<i class="fas fa-chevron-left"></i>';

    status.className = "grid-nav-status";

    next.type = "button";
    next.className = "grid-nav-button";
    next.setAttribute("aria-label", "Next projects");
    next.innerHTML = '<i class="fas fa-chevron-right"></i>';

    function update() {
        cards.forEach((card, index) => {
            card.classList.toggle(
                "is-hidden",
                Math.floor(index / CARDS_PER_PAGE) !== page
            );
        });

        status.textContent = (page + 1) + " / " + totalPages;
        prev.disabled = page === 0;
        next.disabled = page === totalPages - 1;
    }

    prev.addEventListener("click", () => {
        if (page === 0) return;

        page--;
        update();
    });

    next.addEventListener("click", () => {
        if (page === totalPages - 1) return;

        page++;
        update();
    });

    nav.appendChild(prev);
    nav.appendChild(status);
    nav.appendChild(next);

    grid.parentNode.insertBefore(nav, grid.nextSibling);

    update();
}

function renderProjectsContent(content) {
    const projects = Array.isArray(content.projects) ? content.projects : [];
    const people = Array.isArray(content.people) ? content.people : [];
    const peopleById = {};

    people.forEach(person => {
        if (person && person.id) {
            peopleById[person.id] = person;
        }
    });

    const featuredGrid = document.getElementById("projectsGrid");
    const academicGrid = document.getElementById("academicGrid");

    if (featuredGrid) {
        featuredGrid.innerHTML = "";

        const featuredCards = projects
            .filter(project => project.section !== "academic")
            .map(project => buildProjectCard(project, peopleById));

        featuredCards.forEach(card => featuredGrid.appendChild(card));

        setupGridPagination(featuredGrid, featuredCards, "projectsGrid");
    }

    if (academicGrid) {
        academicGrid.innerHTML = "";

        const academicCards = projects
            .filter(project => project.section === "academic")
            .map(project => buildProjectCard(project, peopleById));

        academicCards.forEach(card => academicGrid.appendChild(card));

        setupGridPagination(academicGrid, academicCards, "academicGrid");
    }
}

const CERTIFICATE_AUTOSCROLL_MS = 4500;

let certificateAutoTimer = null;

function certificateTitle(entry, index) {
    if (typeof entry === "string") {
        const filename = entry.split(/[\\/]/).pop() || entry;

        return filename
            .replace(/\.[^.]+$/, "")
            .replace(/[-_]+/g, " ")
            .trim() || "Certificate " + (index + 1);
    }

    return contentText(entry.title) || "Certificate " + (index + 1);
}

function isCertificatePdf(source) {
    return /\.pdf(?:[?#].*)?$/i.test(source);
}

function buildCertificateImage(entry, index) {
    const data = entry && typeof entry === "object" ? entry : {};
    const imagePath = typeof entry === "string" ? entry : contentText(data.image);
    const imageSrc = safeImageSrc(imagePath);
    const credentialUrl = safeHref(data.url);
    const title = certificateTitle(entry, index);

    if (imageSrc && !isCertificatePdf(imageSrc)) {
        const image = document.createElement("img");

        image.src = imageSrc;
        image.alt = title;
        image.loading = "lazy";

        return image;
    }

    const target = credentialUrl || imageSrc;
    const link = document.createElement(target ? "a" : "span");
    const icon = document.createElement("i");

    link.className = "certificate-link";

    if (target) {
        link.href = target;
        link.target = "_blank";
        link.rel = "noopener";
    }

    link.setAttribute("aria-label", "Open " + title);

    icon.className = isCertificatePdf(imageSrc)
        ? "fas fa-file-pdf"
        : "fas fa-award";

    link.appendChild(icon);

    return link;
}

function setupCertificatesCarousel(track, cards) {
    document.querySelectorAll(".certificate-nav").forEach(node => node.remove());

    if (certificateAutoTimer) {
        clearInterval(certificateAutoTimer);
        certificateAutoTimer = null;
    }

    if (track._certificateScrollHandler) {
        track.removeEventListener("scroll", track._certificateScrollHandler);
        track._certificateScrollHandler = null;
    }

    if (cards.length <= 1) return;

    const shell = track.parentNode;
    const prev = document.createElement("button");
    const next = document.createElement("button");

    prev.type = "button";
    prev.className = "certificate-nav certificate-prev";
    prev.setAttribute("aria-label", "Previous certificate");
    prev.innerHTML = '<i class="fas fa-chevron-left"></i>';

    next.type = "button";
    next.className = "certificate-nav certificate-next";
    next.setAttribute("aria-label", "Next certificate");
    next.innerHTML = '<i class="fas fa-chevron-right"></i>';

    let index = 0;
    let paused = false;
    let scrollTimer = null;
let contributionRefreshTimer = null;

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    function cardOffset(position) {
        return cards[position].offsetLeft - cards[0].offsetLeft;
    }

    function goTo(position, behavior) {
        index = (position + cards.length) % cards.length;
        track.scrollTo({
            left: cardOffset(index),
            behavior: behavior || (reduceMotion ? "auto" : "smooth")
        });
    }

    function startAuto() {
        if (certificateAutoTimer) clearInterval(certificateAutoTimer);
        if (reduceMotion) return;

        certificateAutoTimer = setInterval(() => {
            if (paused || document.hidden) return;
            goTo(index + 1);
        }, CERTIFICATE_AUTOSCROLL_MS);
    }

    prev.addEventListener("click", () => {
        goTo(index - 1);
        startAuto();
    });

    next.addEventListener("click", () => {
        goTo(index + 1);
        startAuto();
    });

    [track, prev, next].forEach(element => {
        element.addEventListener("mouseenter", () => { paused = true; });
        element.addEventListener("mouseleave", () => { paused = false; });
        element.addEventListener("focusin", () => { paused = true; });
        element.addEventListener("focusout", () => { paused = false; });
    });

    track._certificateScrollHandler = () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
            let closest = 0;
            let best = Infinity;

            cards.forEach((card, position) => {
                const distance = Math.abs(cardOffset(position) - track.scrollLeft);
                if (distance < best) {
                    best = distance;
                    closest = position;
                }
            });

            index = closest;
        }, 120);
    };

    track.addEventListener("scroll", track._certificateScrollHandler, { passive: true });

    shell.insertBefore(prev, track);
    shell.appendChild(next);

    startAuto();
}

function renderCertificatesContent(content) {
    const track = document.getElementById("certificatesGrid");
    const empty = document.getElementById("certificatesEmpty");

    if (!track) return;

    const entries = Array.isArray(content.certificates)
        ? content.certificates
        : (Array.isArray(window.CERTIFICATES) ? window.CERTIFICATES : []);

    const certificates = entries.filter(entry => {
        if (typeof entry === "string") return Boolean(entry.trim());

        return Boolean(
            entry &&
            typeof entry === "object" &&
            (entry.image || entry.url || entry.title)
        );
    });

    track.innerHTML = "";

    if (empty) empty.hidden = certificates.length > 0;

    if (!certificates.length) {
        setupCertificatesCarousel(track, []);
        return;
    }

    const cards = certificates.map(buildCertificateImage);

    cards.forEach(card => track.appendChild(card));

    track.classList.toggle("is-carousel", cards.length > 1);

    setupCertificatesCarousel(track, cards);
}

function renderSocialLinks(containerId, socials, placement) {
    const container = document.getElementById(containerId);

    if (!container || !Array.isArray(socials)) return;

    container.innerHTML = "";

    socials
        .filter(social => {
            if (!social || !safeHref(social.url)) return false;

            return placement === "hero"
                ? social.hero !== false
                : social.footer !== false;
        })
        .forEach(social => {
            const link = document.createElement("a");
            const icon = document.createElement("i");

            link.href = safeHref(social.url);
            link.target = "_blank";
            link.rel = "noopener";
            link.setAttribute(
                "aria-label",
                contentText(social.label) || "Social link"
            );

            icon.className = contentText(social.icon) || "fas fa-link";

            link.appendChild(icon);
            container.appendChild(link);
        });
}

function renderContactDetails(content) {
    const contacts = content.contacts || {};
    const location = document.getElementById("locationText");
    const status = document.getElementById("aboutStatus");
    const emailList = document.getElementById("emailList");

    if (location && typeof contacts.location === "string") {
        location.textContent = contacts.location.trim();
    }

    if (status && typeof contacts.status === "string") {
        status.textContent = contacts.status.trim();
    }

    if (emailList && Array.isArray(contacts.emails)) {
        emailList.innerHTML = "";

        contacts.emails
            .map(contentText)
            .filter(Boolean)
            .forEach(email => {
                const emailElement = document.createElement("p");

                emailElement.textContent = email;
                emailList.appendChild(emailElement);
            });
    }

    renderSocialLinks(
        "heroSocials",
        contacts.socials,
        "hero"
    );

    renderSocialLinks(
        "footerSocials",
        contacts.socials,
        "footer"
    );
}

function renderLogosContent(content) {
    const wall = document.getElementById("logoWall");
    const grid = document.getElementById("logoGrid");

    if (!wall || !grid) return;

    const logos = Array.isArray(content.logos)
        ? content.logos.filter(logo => logo && (logo.image || logo.name))
        : [];

    grid.innerHTML = "";

    if (!logos.length) {
        wall.hidden = true;
        return;
    }

    wall.hidden = false;

    logos.forEach(logo => {
        const href = safeHref(logo.url);
        const item = document.createElement(href ? "a" : "div");
        const imageSrc = safeImageSrc(logo.image);
        const name = contentText(logo.name);

        item.className = "logo-item";

        if (href) {
            item.href = href;
            item.target = "_blank";
            item.rel = "noopener";
        }

        if (imageSrc) {
            const image = document.createElement("img");

            image.src = imageSrc;
            image.alt = name || "Logo";
            image.loading = "lazy";

            item.appendChild(image);
        }

        if (name) {
            const label = document.createElement("span");

            label.className = "logo-name";
            label.textContent = name;

            item.appendChild(label);
        }

        grid.appendChild(item);
    });
}

const GITHUB_USERNAME = "ClydeLimbaga420";
const CONTRIBUTIONS_URL = `https://raw.githubusercontent.com/${GITHUB_USERNAME}/Clyde-s-Profile/contributions-data/contributions.json`;
const CONTRIBUTION_REFRESH_CRON = { hourUtc: 3, minuteUtc: 23 };

function formatContributionDate(dateString) {
    return new Date(`${dateString}T12:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function renderContributionCalendar(contributions) {
    const calendar = document.getElementById("contributionCalendar");
    if (!calendar) return;

    calendar.innerHTML = "";

    const byDate = new Map();

    contributions.forEach(entry => {
        if (entry && entry.date) {
            byDate.set(entry.date, entry);
        }
    });

    const dates = Array.from(byDate.keys()).sort();

    if (!dates.length) return;

    const start = new Date(`${dates[0]}T12:00:00`);
    const end = new Date(`${dates[dates.length - 1]}T12:00:00`);
    const gridStart = new Date(start);
    gridStart.setDate(gridStart.getDate() - gridStart.getDay());

    const totalWeeks = Math.ceil(((end - gridStart) / 86400000 + 1) / 7);

    const months = document.createElement("div");
    months.className = "contribution-months";
    months.style.gridTemplateColumns = `repeat(${totalWeeks}, var(--contribution-cell))`;

    const body = document.createElement("div");
    body.className = "contribution-body";

    const weekdays = document.createElement("div");
    weekdays.className = "contribution-weekdays";

    ["", "Mon", "", "Wed", "", "Fri", ""].forEach(label => {
        const dayLabel = document.createElement("span");
        dayLabel.textContent = label;
        weekdays.appendChild(dayLabel);
    });

    const grid = document.createElement("div");
    grid.className = "contribution-grid";
    grid.style.gridTemplateColumns = `repeat(${totalWeeks}, var(--contribution-cell))`;

    const cursor = new Date(gridStart);
    let lastLabeledMonth = "";

    for (let week = 0; week < totalWeeks; week++) {
        let monthLabel = "";

        for (let day = 0; day < 7; day++) {
            const key = [
                cursor.getFullYear(),
                String(cursor.getMonth() + 1).padStart(2, "0"),
                String(cursor.getDate()).padStart(2, "0")
            ].join("-");

            const entry = byDate.get(key);
            const cell = document.createElement("span");
            cell.className = "contribution-cell";

            if (entry) {
                const count = Number(entry.count) || 0;
                const level = Math.max(0, Math.min(4, Number(entry.level) || 0));
                const description = `${count} ${count === 1 ? "contribution" : "contributions"} on ${formatContributionDate(key)}`;

                cell.dataset.level = String(level);
                cell.title = description;
                cell.setAttribute("aria-label", description);
            } else {
                cell.classList.add("is-empty");
                cell.setAttribute("aria-hidden", "true");
            }

            grid.appendChild(cell);

            const monthKey = `${cursor.getFullYear()}-${cursor.getMonth()}`;

            if (monthKey !== lastLabeledMonth && cursor.getDate() <= 7 && cursor <= end) {
                monthLabel = cursor.toLocaleDateString("en-US", { month: "short" });
                lastLabeledMonth = monthKey;
            }

            cursor.setDate(cursor.getDate() + 1);
        }

        const month = document.createElement("span");
        month.className = "contribution-month";
        month.textContent = monthLabel;
        months.appendChild(month);
    }

    body.appendChild(weekdays);
    body.appendChild(grid);
    calendar.appendChild(months);
    calendar.appendChild(body);
}

function getNextContributionRefresh(now = new Date()) {
    const next = new Date(Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        CONTRIBUTION_REFRESH_CRON.hourUtc,
        CONTRIBUTION_REFRESH_CRON.minuteUtc,
        0,
        0
    ));

    if (next <= now) {
        next.setUTCDate(next.getUTCDate() + 1);
    }

    return next;
}

function formatContributionCountdown(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
        return `${hours}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
    }

    return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

function startContributionRefreshCountdown() {
    const target = document.getElementById("contributionNextRefresh");
    if (!target) return;

    const update = () => {
        const now = new Date();
        const next = getNextContributionRefresh(now);
        const localTime = next.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        target.textContent = `Next refresh in ${formatContributionCountdown(next - now)} (${localTime} local)`;
        target.title = `Scheduled GitHub Action: daily at 03:23 UTC (${localTime} local)`;
    };

    update();
    if (contributionRefreshTimer) clearInterval(contributionRefreshTimer);
    contributionRefreshTimer = setInterval(update, 1000);
}

function renderContributionStats(contributions) {
    const sorted = [...contributions].sort((a, b) => String(a.date).localeCompare(String(b.date)));

    let total = 0;
    let activeDays = 0;
    let longest = 0;
    let run = 0;
    let previousRun = 0;

    sorted.forEach(entry => {
        const count = Number(entry.count) || 0;
        total += count;

        if (count > 0) {
            activeDays++;
            run++;
            previousRun = run;

            if (run > longest) {
                longest = run;
            }
        } else {
            run = 0;
        }
    });

    const lastActive = sorted.length > 0 && (Number(sorted[sorted.length - 1].count) || 0) > 0;
    const current = lastActive ? run : previousRun;

    const totalEl = document.getElementById("contributionTotal");
    const currentEl = document.getElementById("contributionCurrentStreak");
    const longestEl = document.getElementById("contributionLongestStreak");
    const activeEl = document.getElementById("contributionActiveDays");

    if (totalEl) totalEl.textContent = total.toLocaleString();
    if (currentEl) currentEl.textContent = `${current} ${current === 1 ? "day" : "days"}`;
    if (longestEl) longestEl.textContent = `${longest} ${longest === 1 ? "day" : "days"}`;
    if (activeEl) activeEl.textContent = `${activeDays} ${activeDays === 1 ? "day" : "days"}`;

    const calendar = document.getElementById("contributionCalendar");

    if (calendar) {
        calendar.setAttribute("aria-label", `GitHub contribution calendar: ${total.toLocaleString()} contributions in the last year`);
    }
}

async function loadGithubContributions() {
    const status = document.getElementById("contributionStatus");

    try {
        let data = null;

        try {
            const response = await fetch(`${CONTRIBUTIONS_URL}?t=${Date.now()}`, { cache: "no-cache" });
            if (response.ok) {
                data = await response.json();
            }
        } catch (error) {
            data = null;
        }

        if (!data || !Array.isArray(data.contributions) || !data.contributions.length) {
            const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            data = await response.json();
        }

        const contributions = Array.isArray(data.contributions) ? data.contributions : [];
        if (!contributions.length) throw new Error("No contribution data");

        renderContributionCalendar(contributions);
        renderContributionStats(contributions);

        if (status) {
            if (data && data.updatedAt) {
                const updated = new Date(data.updatedAt);
                const updatedLabel = Number.isNaN(updated.getTime())
                    ? "Updated from GitHub"
                    : `Updated ${updated.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`;
                status.textContent = updatedLabel;
            } else {
                status.textContent = "Updated from GitHub";
            }
        }
    } catch (error) {
        if (status) {
            status.textContent = "Contribution data is temporarily unavailable.";
        }
    }
}

async function loadGithubRepoCount() {
    const target = document.getElementById("githubRepoCount");

    if (!target) return;

    try {
        const response = await fetch(`https://api.github.com/users/${GITHUB_USERNAME}`);

        if (!response.ok) {
            target.textContent = "Unavailable";
            return;
        }

        const data = await response.json();

        if (typeof data.public_repos === "number") {
            target.textContent = String(data.public_repos);
        }
    } catch (error) {
        target.textContent = "Unavailable";
    }
}

function loadSiteContent() {
    const isPreview = new URLSearchParams(window.location.search).get("preview") === "draft";

    if (isPreview) {
        try {
            const draft = localStorage.getItem("siteContentDraft");
            if (draft) {
                const parsed = JSON.parse(draft);
                if (parsed && typeof parsed === "object") {
                    return parsed;
                }
            }
        } catch (error) {
            // Ignore draft load errors and fall back to embedded content.
        }
    }

    return window.SITE_CONTENT;
}

function setContentText(id, value) {
    const node = typeof id === "string" ? document.getElementById(id) : id;

    if (!node || value == null) return;

    node.textContent = contentText(value);
}

function setContentImage(id, value) {
    const src = safeImageSrc(value);
    const node = typeof id === "string" ? document.getElementById(id) : id;

    if (!node || !src) return;

    node.src = src;
}

function renderProfileContent(content) {
    const profile = content.profile && typeof content.profile === "object"
        ? content.profile
        : {};
    const hero = content.hero && typeof content.hero === "object"
        ? content.hero
        : {};

    if (contentText(profile.pageTitle)) {
        document.title = contentText(profile.pageTitle);
    }

    const description = document.getElementById("metaDescription");

    if (description && contentText(profile.metaDescription)) {
        description.setAttribute("content", contentText(profile.metaDescription));
    }

    setContentText("brandLetter", profile.brandLetter);
    setContentText("brandName", profile.brandName);
    setContentText("brandAcronym", profile.brandAcronym);
    setContentText("footerBrand", profile.footerBrand);
    setContentText("footerTagline", profile.footerTagline);
    setContentText("copyrightName", profile.copyrightName);
    setContentText("copyrightNote", profile.copyrightNote);

    if (Array.isArray(content.navigation)) {
        content.navigation.forEach(item => {
            if (!item || typeof item !== "object") return;

            const key = contentText(item.id)
                .toLowerCase()
                .replace(/[^a-z0-9-]/g, "");
            const link = key
                ? document.querySelector('#navMenu [data-nav="' + key + '"]')
                : null;

            setContentText(link, item.label);
        });
    }

    setContentText("heroEyebrow", hero.eyebrow);
    setContentText("greetingWord", hero.greeting);
    setContentText("heroName", hero.name);
    setContentText("heroHeadline", hero.headline);
    setContentText("heroDescription", hero.description);

    setContentImage("heroPhotoLight", hero.photoLight);
    setContentImage("heroPhotoLightHover", hero.photoLightHover);
    setContentImage("heroPhotoDark", hero.photoDark);
    setContentImage("heroPhotoDarkHover", hero.photoDarkHover);

    const buttons = document.getElementById("heroButtons");

    if (buttons && Array.isArray(hero.buttons)) {
        buttons.innerHTML = "";

        hero.buttons.forEach(item => {
            const href = safeHref(item && item.href);
            const label = contentText(item && item.label);
            const anchor = document.createElement("a");

            anchor.href = href || "#";
            anchor.className = (item && item.style === "primary")
                ? "primary-button"
                : "secondary-button";

            if (/^https?:\/\//i.test(href)) {
                anchor.target = "_blank";
                anchor.rel = "noopener";
            }

            anchor.appendChild(document.createTextNode(label));

            const icon = contentText(item && item.icon);

            if (icon) {
                const iconNode = document.createElement("i");

                iconNode.className = icon;
                anchor.appendChild(iconNode);
            }

            buttons.appendChild(anchor);
        });
    }
}

function renderAboutContent(content) {
    const about = content.about && typeof content.about === "object"
        ? content.about
        : {};

    if (Array.isArray(about.paragraphs)) {
        const wrap = document.getElementById("aboutText");

        if (wrap) {
            wrap.innerHTML = "";

            about.paragraphs.forEach(paragraph => {
                const value = contentText(paragraph);
                if (!value) return;

                const node = document.createElement("p");

                node.textContent = value;
                wrap.appendChild(node);
            });
        }
    }

    setContentText("aboutBirthday", about.birthday);

    if (about.detailLabels && typeof about.detailLabels === "object") {
        document.querySelectorAll("[data-detail-label]").forEach(label => {
            setContentText(label, about.detailLabels[label.dataset.detailLabel]);
        });
    }
}

function renderHeadings(content) {
    const sections = Object.assign(
        {},
        content.sections && typeof content.sections === "object"
            ? content.sections
            : {},
        content.about && typeof content.about === "object"
            ? { about: content.about }
            : {}
    );

    document.querySelectorAll("[data-section]").forEach(container => {
        const section = sections[container.dataset.section];

        if (!section || typeof section !== "object") return;

        container.querySelectorAll("[data-heading]").forEach(node => {
            setContentText(node, section[node.dataset.heading]);
        });
    });

    const contact = sections.contact;

    if (contact) {
        setContentText("sendLabel", contact.submitLabel);
    }

    const contributions = sections.contributions;

    if (contributions) {
        const link = document.getElementById("contributionProfileLink");
        const href = safeHref(contributions.profileUrl);

        if (link && href) link.href = href;
        setContentText("contributionProfileLabel", contributions.profileLabel);
    }
}

function renderSkillsContent(content) {
    const grid = document.getElementById("skillsGrid");

    if (!grid || !Array.isArray(content.skills)) return;

    grid.innerHTML = "";

    content.skills.forEach(category => {
        if (!category || typeof category !== "object") return;

        const card = document.createElement("div");
        const heading = document.createElement("div");
        const icon = document.createElement("i");
        const title = document.createElement("h3");
        const tags = document.createElement("div");

        card.className = "skill-category";
        heading.className = "skill-category-heading";
        tags.className = "skill-tags";

        icon.className = contentText(category.icon);
        title.textContent = contentText(category.title);

        heading.appendChild(icon);
        heading.appendChild(title);
        card.appendChild(heading);

        if (Array.isArray(category.tags)) {
            category.tags.forEach(tag => {
                const value = contentText(tag);
                if (!value) return;

                const span = document.createElement("span");

                span.textContent = value;
                tags.appendChild(span);
            });
        }

        card.appendChild(tags);
        grid.appendChild(card);
    });
}

function renderEducationContent(content) {
    const timeline = document.getElementById("educationTimeline");

    if (!timeline || !Array.isArray(content.education)) return;

    timeline.innerHTML = "";

    content.education.forEach(entry => {
        if (!entry || typeof entry !== "object") return;

        const item = document.createElement("div");
        const dot = document.createElement("div");
        const body = document.createElement("div");
        const date = document.createElement("span");
        const school = document.createElement("h3");
        const title = document.createElement("p");
        const description = contentText(entry.description);

        item.className = "timeline-item";
        dot.className = "timeline-dot";
        body.className = "timeline-content";
        date.className = "timeline-date";
        title.className = "timeline-title";

        date.textContent = contentText(entry.date);
        school.textContent = contentText(entry.school);
        title.textContent = contentText(entry.title);

        body.appendChild(date);
        body.appendChild(school);

        if (contentText(entry.title)) {
            body.appendChild(title);
        }

        if (description) {
            const paragraph = document.createElement("p");

            paragraph.textContent = description;
            body.appendChild(paragraph);
        }

        item.appendChild(dot);
        item.appendChild(body);
        timeline.appendChild(item);
    });
}

function renderLearningContent(content) {
    const grid = document.getElementById("learningGrid");

    if (!grid || !Array.isArray(content.learning)) return;

    grid.innerHTML = "";

    content.learning.forEach(card => {
        if (!card || typeof card !== "object") return;

        const article = document.createElement("div");
        const iconWrap = document.createElement("div");
        const icon = document.createElement("i");
        const body = document.createElement("div");
        const title = document.createElement("h3");
        const description = document.createElement("p");
        const status = document.createElement("span");

        article.className = "learning-card";
        iconWrap.className = "learning-icon";
        icon.className = contentText(card.icon);

        title.textContent = contentText(card.title);
        description.textContent = contentText(card.description);
        status.textContent = contentText(card.status);

        iconWrap.appendChild(icon);
        body.appendChild(title);
        body.appendChild(description);

        if (contentText(card.status)) {
            body.appendChild(status);
        }

        article.appendChild(iconWrap);
        article.appendChild(body);
        grid.appendChild(article);
    });
}

function renderSiteContent() {
    const content = loadSiteContent();

    if (!content || typeof content !== "object") return;

    renderProfileContent(content);
    renderAboutContent(content);
    renderHeadings(content);
    renderSkillsContent(content);
    renderEducationContent(content);
    renderLearningContent(content);
    renderProjectsContent(content);
    renderCertificatesContent(content);
    renderContactDetails(content);
    renderLogosContent(content);
}

window.addEventListener("DOMContentLoaded", () => {
    const isDark = localStorage.getItem("darkmode") === "true";
    const button = document.getElementById("themeButton");

    if (isDark) {
        document.body.classList.add("darkmode");
    } else {
        document.body.classList.remove("darkmode");
    }

    if (button) {
        button.innerHTML = isDark
            ? '<i class="fas fa-sun"></i>'
            : '<i class="fas fa-moon"></i>';
    }

    renderSiteContent();

    syncMusicWithTheme();
    startMusic();

    calculateAge();
    updateBirthdayCountdown();
    setRandomGreeting();
    loadGithubRepoCount();
    loadGithubContributions();
    startContributionRefreshCountdown();

    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    const navLinks = document.querySelectorAll("#navMenu a");

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            const navMenu = document.getElementById("navMenu");

            if (navMenu) {
                navMenu.classList.remove("active");
            }
        });
    });
});

emailjs.init({
    publicKey: "km6Tyg98f7Puogtzw"
});

const contactForm = document.getElementById("contactForm");
const sendButton = document.getElementById("send");
const emailToast = document.getElementById("emailToast");

if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
        e.preventDefault();

        sendButton.disabled = true;

        sendButton.innerHTML = `
            Sending...
            <i class="fas fa-spinner fa-spin"></i>
        `;

        emailjs.sendForm(
            "service_nzw6rqb",
            "template_3qoho3c",
            contactForm
        )
        .then(() => {
            contactForm.reset();

            sendButton.disabled = false;

            sendButton.innerHTML = `
                Send Message
                <i class="fas fa-paper-plane"></i>
            `;

            showEmailToast();
        })
        .catch((error) => {
            console.error("EMAILJS ERROR:", error);

            sendButton.disabled = false;

            sendButton.innerHTML = `
                Send Message
                <i class="fas fa-paper-plane"></i>
            `;

            showEmailError();
        });
    });
}

function showEmailToast() {
    if (!emailToast) return;

    emailToast.classList.remove("error");

    const icon = emailToast.querySelector(".toast-icon");
    const title = emailToast.querySelector(".toast-content strong");
    const message = emailToast.querySelector(".toast-content span");

    if (icon) {
        icon.innerHTML = '<i class="fas fa-check"></i>';
    }

    if (title) {
        title.textContent = "Message Sent!";
    }

    if (message) {
        message.textContent =
            "Thanks for reaching out. I'll get back to you soon.";
    }

    emailToast.classList.add("show");

    setTimeout(() => {
        closeEmailToast();
    }, 5000);
}

function showEmailError() {
    if (!emailToast) {
        return;
    }

    const icon = emailToast.querySelector(".toast-icon");
    const title = emailToast.querySelector(".toast-content strong");
    const message = emailToast.querySelector(".toast-content span");

    emailToast.classList.add("error");
    emailToast.classList.add("show");

    if (icon) {
        icon.innerHTML = '<i class="fas fa-xmark"></i>';
    }

    if (title) {
        title.textContent = "Message Failed";
    }

    if (message) {
        message.textContent =
            "Something went wrong. Please try again.";
    }

    setTimeout(() => {
        closeEmailToast();
    }, 5000);
}

function closeEmailToast() {
    if (!emailToast) return;

    emailToast.classList.remove("show");

    setTimeout(() => {
        const icon = emailToast.querySelector(".toast-icon");
        const title = emailToast.querySelector(".toast-content strong");
        const message = emailToast.querySelector(".toast-content span");

        if (icon) {
            icon.innerHTML = '<i class="fas fa-check"></i>';
        }

        if (title) {
            title.textContent = "Message Sent!";
        }

        if (message) {
            message.textContent =
                "Thanks for reaching out. I'll get back to you soon.";
        }

        emailToast.classList.remove("error");
    }, 400);
}

function calculateAge() {
    const birthDate = new Date("2006-02-18");
    const today = new Date();

    let age =
        today.getFullYear() -
        birthDate.getFullYear();

    const monthDiff =
        today.getMonth() -
        birthDate.getMonth();

    if (
        monthDiff < 0 ||
        (
            monthDiff === 0 &&
            today.getDate() < birthDate.getDate()
        )
    ) {
        age--;
    }

    const ageElement = document.getElementById("age");

    if (ageElement) {
        ageElement.textContent = age;
    }
}

function launchConfetti() {
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement("div");

        confetti.style.position = "fixed";
        confetti.style.width = "8px";
        confetti.style.height = "8px";

        confetti.style.background =
            `hsl(${Math.random() * 360}, 100%, 50%)`;

        confetti.style.top = "-10px";

        confetti.style.left =
            Math.random() * window.innerWidth + "px";

        confetti.style.opacity = "0.8";
        confetti.style.zIndex = "9999";
        confetti.style.borderRadius = "50%";

        document.body.appendChild(confetti);

        const fall = setInterval(() => {
            confetti.style.top =
                confetti.offsetTop + 5 + "px";

            if (confetti.offsetTop > window.innerHeight) {
                confetti.remove();
                clearInterval(fall);
            }
        }, 20);
    }
}

function updateBirthdayCountdown() {
    const countdown =
        document.getElementById("birthday-countdown");

    if (!countdown) return;

    const today = new Date();

    let nextBirthday = new Date(
        today.getFullYear(),
        1,
        18
    );

    if (today > nextBirthday) {
        nextBirthday = new Date(
            today.getFullYear() + 1,
            1,
            18
        );
    }

    const diff = nextBirthday - today;

    const days = Math.floor(
        diff / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
        (diff / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
        (diff / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
        (diff / 1000) % 60
    );

    if (
        days === 0 &&
        hours === 0 &&
        minutes === 0 &&
        seconds === 0
    ) {
        countdown.textContent =
            "🎉 It's my birthday today! 🎂";

        launchConfetti();
    } else {
        countdown.textContent =
            `${days}d ${hours}h ${minutes}m ${seconds}s until my B-Day 🎂`;
    }
}

setInterval(updateBirthdayCountdown, 1000);

const bgMusic = document.getElementById("bgMusic");
const musicButton = document.getElementById("musicButton");
const musicDisc = document.getElementById("musicDisc");
const musicTitle = document.getElementById("musicTitle");

const MUSIC_TRACKS = {
    light: { src: "music/lightFantasy.mp3", title: "Light Fantasy" },
    dark: { src: "music/darkFantasy.mp3", title: "Dark Fantasy" }
};

let musicWanted = true;
let musicGestureArmed = false;

function musicThemeKey() {
    return document.body.classList.contains("darkmode") ? "dark" : "light";
}

function updateMusicControls(isPlaying) {
    if (!musicButton || !musicDisc) return;

    musicButton.innerHTML = isPlaying
        ? '<i class="fas fa-pause"></i>'
        : '<i class="fas fa-play"></i>';

    musicButton.setAttribute(
        "aria-label",
        isPlaying ? "Pause music" : "Play music"
    );

    musicDisc.classList.toggle("playing", isPlaying);
}

function syncMusicWithTheme() {
    if (!bgMusic) return;

    const track = MUSIC_TRACKS[musicThemeKey()];

    if (bgMusic.dataset.track !== track.src) {
        bgMusic.dataset.track = track.src;
        bgMusic.src = track.src;
        bgMusic.load();
    }

    if (musicTitle) {
        musicTitle.textContent = track.title;
    }
}

function disarmMusicGesture() {
    if (!musicGestureArmed) return;

    document.removeEventListener("pointerdown", startMusicOnGesture);
    document.removeEventListener("keydown", startMusicOnGesture);

    musicGestureArmed = false;
}

function startMusicOnGesture(event) {
    if (musicButton && event && event.target && musicButton.contains(event.target)) {
        return;
    }

    disarmMusicGesture();
    startMusic();
}

function armMusicGesture() {
    if (musicGestureArmed) return;

    musicGestureArmed = true;
    document.addEventListener("pointerdown", startMusicOnGesture);
    document.addEventListener("keydown", startMusicOnGesture);
}

function startMusic() {
    if (!bgMusic || !musicButton || !musicDisc) return;

    musicWanted = true;
    syncMusicWithTheme();

    const attempt = bgMusic.play();

    if (attempt && typeof attempt.catch === "function") {
        attempt
            .then(() => {
                disarmMusicGesture();
                updateMusicControls(true);
            })
            .catch(() => {
                updateMusicControls(false);
                armMusicGesture();
            });
    } else {
        disarmMusicGesture();
        updateMusicControls(true);
    }
}

function toggleMusic() {
    if (!bgMusic || !musicButton || !musicDisc) return;

    if (bgMusic.paused) {
        startMusic();
    } else {
        musicWanted = false;
        disarmMusicGesture();
        bgMusic.pause();
        updateMusicControls(false);
    }
}

// SEASONAL PARTICLE EFFECTS
function isHalloween(date = new Date()) {
    const month = date.getMonth(); // 0 = Jan
    const day = date.getDate();
    return (month === 9 && day === 31) || (month === 10 && day <= 2);
}

function getSeason(date = new Date()) {
    const month = date.getMonth(); // 0 = Jan
    if (month === 11 || month <= 1) return "winter";
    if (month >= 2 && month <= 4) return "spring";
    if (month >= 5 && month <= 7) return "summer";
    return "autumn";
}

const SEASON_CONFIG = {
    winter: { symbols: ["❄", "❅", "❆"], count: 4, interval: 3200, minSize: 10, maxSize: 20, minDuration: 8, maxDuration: 16 },
    spring: { symbols: ["🌸", "🌷", "💮"], count: 4, interval: 3400, minSize: 14, maxSize: 22, minDuration: 9, maxDuration: 17 },
    autumn: { symbols: ["🍁", "🍂"], count: 4, interval: 3000, minSize: 14, maxSize: 24, minDuration: 7, maxDuration: 14 },
    summer: { symbols: ["✨"], count: 5, minSize: 6, maxSize: 12, minDuration: 4, maxDuration: 7, firefly: true }
};

const HALLOWEEN_CONFIG = {
    symbols: ["🦇", "🎃", "👻", "🕸"],
    count: 5,
    interval: 2400,
    minSize: 14,
    maxSize: 26,
    minDuration: 8,
    maxDuration: 15
};

function startHalloweenDecor() {
    if (document.getElementById("halloweenDecor")) return;

    const decor = document.createElement("div");
    decor.id = "halloweenDecor";
    decor.setAttribute("aria-hidden", "true");

    const web = `
        <svg viewBox="0 0 200 200" focusable="false">
            <g fill="none" stroke="currentColor" stroke-width="2">
                <path d="M0 0 L200 0 M0 0 L184.8 76.5 M0 0 L141.4 141.4 M0 0 L76.5 184.8 M0 0 L0 200" />
                <path d="M40 0 A40 40 0 0 1 0 40" />
                <path d="M80 0 A80 80 0 0 1 0 80" />
                <path d="M120 0 A120 120 0 0 1 0 120" />
                <path d="M160 0 A160 160 0 0 1 0 160" />
                <path d="M200 0 A200 200 0 0 1 0 200" />
            </g>
        </svg>`;

    decor.innerHTML = `
        <div class="halloween-web web-tl">${web}</div>
        <div class="halloween-web web-tr">${web}</div>
        <div class="halloween-web web-bl">${web}</div>
        <div class="halloween-web web-br">${web}</div>
        <span class="halloween-spider">🕷</span>
        <span class="halloween-bat bat-1">🦇</span>
        <span class="halloween-bat bat-2">🦇</span>
        <span class="halloween-bat bat-3">🦇</span>
        <div class="halloween-pumpkin pumpkin-left"></div>
        <div class="halloween-pumpkin pumpkin-right"></div>
    `;

    document.body.appendChild(decor);
}

const wind = {
    x: 0,
    y: 0,
    tilt: 0,
    targetX: 0,
    targetY: 0,
    lastX: null,
    lastY: null,
    frame: null
};

const windLayers = new Set();

function handlePointerWind(event) {
    if (wind.lastX !== null) {
        const dx = event.clientX - wind.lastX;
        const dy = event.clientY - wind.lastY;

        wind.targetX = Math.max(-260, Math.min(260, dx * 5));
        wind.targetY = Math.max(-60, Math.min(60, dy * 1.5));
    }

    wind.lastX = event.clientX;
    wind.lastY = event.clientY;

    if (wind.frame === null) {
        wind.frame = requestAnimationFrame(updateWind);
    }
}

function updateWind() {
    wind.x += (wind.targetX - wind.x) * 0.14;
    wind.y += (wind.targetY - wind.y) * 0.14;
    wind.targetX *= 0.88;
    wind.targetY *= 0.88;
    wind.tilt = Math.max(-26, Math.min(26, wind.x / 7));

    document.documentElement.style.setProperty(
        "--wind-tilt",
        wind.tilt.toFixed(1) + "deg"
    );

    const transform =
        `translate3d(${wind.x.toFixed(1)}px, ${wind.y.toFixed(1)}px, 0)`;

    windLayers.forEach(layer => {
        layer.style.transform = transform;
    });

    if (Math.abs(wind.x) < 0.2 && Math.abs(wind.y) < 0.2 &&
        Math.abs(wind.targetX) < 0.2 && Math.abs(wind.targetY) < 0.2) {
        wind.x = 0;
        wind.y = 0;
        wind.tilt = 0;

        document.documentElement.style.setProperty("--wind-tilt", "0deg");

        windLayers.forEach(layer => {
            layer.style.transform = "";
        });

        wind.frame = null;
        return;
    }

    wind.frame = requestAnimationFrame(updateWind);
}

window.addEventListener("pointermove", handlePointerWind, { passive: true });

window.addEventListener("blur", () => {
    wind.lastX = null;
    wind.lastY = null;
});

function spawnParticle(config) {
    const el = document.createElement("span");
    const layer = document.createElement("div");
    const symbol = config.symbols[Math.floor(Math.random() * config.symbols.length)];
    const size = config.minSize + Math.random() * (config.maxSize - config.minSize);
    const duration = config.minDuration + Math.random() * (config.maxDuration - config.minDuration);
    const drift = (Math.random() - 0.5) * 160;

    el.textContent = symbol;
    el.className = config.firefly ? "seasonal-particle particle-firefly" : "seasonal-particle";
    el.style.fontSize = size + "px";
    el.style.setProperty("--drift", drift + "px");
    el.style.setProperty("--spin", (Math.random() * 360) + "deg");
    el.style.animationDuration = duration + "s";

    layer.className = "particle-wind";
    layer.style.left = Math.random() * 100 + "vw";
    layer.appendChild(el);

    if (config.firefly) {
        el.style.top = Math.random() * 90 + "vh";
        el.style.animationDelay = (Math.random() * 3) + "s";
    }

    document.body.appendChild(layer);
    windLayers.add(layer);

    if (!config.firefly) {
        el.addEventListener("animationend", () => {
            windLayers.delete(layer);
            layer.remove();
        });
    }
}

function startSnowDrops() {
    const canvas = document.createElement("canvas");

    canvas.className = "snow-drops";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
        canvas.remove();
        return;
    }

    const amount = 0.6;
    const drops = [];
    let width = 0;
    let height = 0;
    let wind = 0;
    let lastX = null;

    const resize = () => {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * ratio;
        canvas.height = height * ratio;
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const createDrop = (burst, y) => {
        const speed = burst
            ? 1.5 + Math.random() * 2.5
            : 0.4 + Math.random() * 0.8;

        return {
            x: Math.random() * width,
            y: y === undefined ? -10 : y,
            r: burst ? 1.5 + Math.random() * 2.5 : 1 + Math.random() * 2,
            vy: speed,
            vy0: speed,
            drift: 0.3 + Math.random() * 0.8,
            phase: Math.random() * Math.PI * 2,
            burst: burst
        };
    };

    const onPointerMove = event => {
        if (lastX !== null) {
            wind = Math.max(
                -4,
                Math.min(4, wind + (event.clientX - lastX) * 0.04)
            );
        }

        lastX = event.clientX;
    };

    const draw = () => {
        wind *= 0.96;

        const target = Math.round(width / 14 * amount);
        let falling = 0;

        drops.forEach(drop => {
            if (!drop.burst) falling++;
        });

        if (falling < target && Math.random() < 0.3 * amount) {
            drops.push(createDrop(false));
        }

        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = document.body.classList.contains("darkmode")
            ? "rgba(255, 255, 255, 0.85)"
            : "rgba(37, 99, 235, 0.28)";

        for (let i = drops.length - 1; i >= 0; i--) {
            const drop = drops[i];

            drop.phase += 0.01;
            drop.vy += (drop.vy0 - drop.vy) * 0.1;
            drop.y += drop.vy;
            drop.x += Math.sin(drop.phase) * drop.drift + wind * drop.r * 0.5;

            if (drop.x < -10) drop.x = width + 10;
            if (drop.x > width + 10) drop.x = -10;

            if (drop.y > height + 10) {
                if (!drop.burst && falling <= target) {
                    drop.y = -10;
                    drop.x = Math.random() * width;
                } else {
                    drops.splice(i, 1);
                    continue;
                }
            }

            ctx.beginPath();
            ctx.arc(drop.x, drop.y, drop.r, 0, Math.PI * 2);
            ctx.fill();
        }

        requestAnimationFrame(draw);
    };

    resize();

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    for (let i = 0; i < 160; i++) {
        drops.push(createDrop(true, -Math.random() * height * 0.6));
    }

    draw();
}

function startSeasonalEffect() {
    if (isHalloween()) {
        document.body.classList.add("season-halloween");
        startHalloweenDecor();

        const halloween = HALLOWEEN_CONFIG;
        for (let i = 0; i < halloween.count; i++) {
            setTimeout(() => spawnParticle(halloween), Math.random() * 3000);
        }
        setInterval(() => spawnParticle(halloween), halloween.interval);
        return;
    }

    const season = getSeason();
    document.body.classList.toggle("season-summer", season === "summer");

    const config = SEASON_CONFIG[season];
    if (!config) return;

    if (config.firefly) {
        for (let i = 0; i < config.count; i++) spawnParticle(config);
        return;
    }

    // Spawn a burst, then keep spawning on an interval to keep it going
    for (let i = 0; i < config.count / 2; i++) {
        setTimeout(() => spawnParticle(config), Math.random() * 4000);
    }
    setInterval(() => spawnParticle(config), config.interval || 3200);
}

// RANDOM GREETING ON LOAD
const GREETINGS = [
    "Hi", "Hola", "Bonjour", "Ciao", "Hallo", "Olá",
    "Kumusta", "こんにちは", "안녕하세요", "你好",
    "Salam", "Namaste", "Привет", "Merhaba", "Yassou"
];

function setRandomGreeting() {
    const el = document.getElementById("greetingWord");
    if (!el) return;

    const content = loadSiteContent();
    const custom = content && content.hero
        ? contentText(content.hero.greeting)
        : "";

    if (custom) return;

    const greeting = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    el.textContent = greeting;
}

window.addEventListener("DOMContentLoaded", () => {
    startSeasonalEffect();
    startSnowDrops();
});
