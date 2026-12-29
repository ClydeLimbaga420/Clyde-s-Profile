(function () {
    "use strict";

    const DRAFT_KEY = "siteContentDraft";
    const PUBLISH_KEY = "publishConfig";
    const PUBLISH_DEFAULTS = {
        repo: "ClydeLimbaga420/Clyde-s-Profile",
        branch: "main",
        path: "content.js",
        token: ""
    };
    const DEFAULT_ICON = "fas fa-code";
    // Client-side gate only. Change both hashes together when changing the password.
    const PASSWORD_HASH = "4a1979b29e84d77fdf5ed772531ec92470f7a2388c95921ec76b35e72014c7f2";
    const PASSWORD_FALLBACK_HASH = "af2eedc4";
    const UNLOCK_KEY = "adminUnlocked";

    const embedded = normalize(deepClone(window.SITE_CONTENT || {}));
    const draft = loadDraft();

    let state = draft ? normalize(draft, embedded) : deepClone(embedded);
    let editing = { project: null, person: null, logo: null };
    let pendingProjectImage = "";
    let pendingPersonImage = "";
    let pendingLogoImage = "";
    let saveTimer = null;
    let toastTimer = null;
    let adminStarted = false;

    const $ = id => document.getElementById(id);

    document.body.classList.toggle("admin-locked", !isUnlocked());

    function text(value) {
        return typeof value === "string" ? value.trim() : "";
    }

    function deepClone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function emptyContent() {
        return {
            version: 1,
            profile: {
                brandLetter: "",
                brandName: "",
                brandAcronym: "",
                pageTitle: "",
                metaDescription: "",
                footerBrand: "",
                footerTagline: "",
                copyrightName: "",
                copyrightNote: ""
            },
            navigation: [],
            hero: {
                eyebrow: "",
                greeting: "",
                name: "",
                headline: "",
                description: "",
                buttons: [],
                photoLight: "",
                photoLightHover: "",
                photoDark: "",
                photoDarkHover: ""
            },
            about: {
                label: "",
                title: "",
                subtitle: "",
                paragraphs: [],
                birthday: "",
                detailLabels: {
                    location: "",
                    email: "",
                    birthday: "",
                    status: "",
                    repos: ""
                }
            },
            sections: {},
            skills: [],
            education: [],
            learning: [],
            certificates: [],
            projects: [],
            people: [],
            contacts: {
                location: "",
                status: "",
                emails: [],
                socials: []
            },
            logos: []
        };
    }

    function pick(raw, base, key) {
        if (raw && Object.prototype.hasOwnProperty.call(raw, key)) {
            return raw[key];
        }

        return base ? base[key] : undefined;
    }

    function pickArray(raw, base, key) {
        const value = pick(raw, base, key);

        return Array.isArray(value) ? value : [];
    }

    function normalizeHeading(raw, base) {
        const heading = raw && typeof raw === "object" ? raw : {};
        const fallback = base && typeof base === "object" ? base : {};

        return {
            label: text(pick(heading, fallback, "label")),
            title: text(pick(heading, fallback, "title")),
            subtitle: text(pick(heading, fallback, "subtitle"))
        };
    }

    function normalize(raw, base) {
        const content = raw && typeof raw === "object" ? raw : {};
        const fallback = base && typeof base === "object"
            ? base
            : emptyContent();
        const profile = pick(content, fallback, "profile") || {};
        const profileBase = fallback.profile || {};
        const hero = pick(content, fallback, "hero") || {};
        const heroBase = fallback.hero || {};
        const about = pick(content, fallback, "about") || {};
        const aboutBase = fallback.about || {};
        const detailLabels = about.detailLabels || {};
        const detailBase = aboutBase.detailLabels || {};
        const sections = pick(content, fallback, "sections") || {};
        const sectionsBase = fallback.sections || {};
        const sectionKeys = new Set([
            ...Object.keys(sectionsBase),
            ...Object.keys(sections)
        ]);
        const normalizedSections = {};

        sectionKeys.forEach(key => {
            const heading = normalizeHeading(sections[key], sectionsBase[key]);

            normalizedSections[key] = key === "contributions"
                ? Object.assign(heading, {
                    profileUrl: text(pick(
                        sections.contributions || {},
                        sectionsBase.contributions || {},
                        "profileUrl"
                    )),
                    profileLabel: text(pick(
                        sections.contributions || {},
                        sectionsBase.contributions || {},
                        "profileLabel"
                    ))
                })
                : key === "contact"
                    ? Object.assign(heading, {
                        submitLabel: text(pick(
                            sections.contact || {},
                            sectionsBase.contact || {},
                            "submitLabel"
                        ))
                    })
                    : heading;
        });

        const contacts = pick(content, fallback, "contacts") || {};
        const contactsBase = fallback.contacts || {};

        return {
            version: 1,
            profile: {
                brandLetter: text(pick(profile, profileBase, "brandLetter")),
                brandName: text(pick(profile, profileBase, "brandName")),
                brandAcronym: text(pick(profile, profileBase, "brandAcronym")),
                pageTitle: text(pick(profile, profileBase, "pageTitle")),
                metaDescription: text(pick(profile, profileBase, "metaDescription")),
                footerBrand: text(pick(profile, profileBase, "footerBrand")),
                footerTagline: text(pick(profile, profileBase, "footerTagline")),
                copyrightName: text(pick(profile, profileBase, "copyrightName")),
                copyrightNote: text(pick(profile, profileBase, "copyrightNote"))
            },
            navigation: pickArray(content, fallback, "navigation")
                .filter(item => item && typeof item === "object")
                .map((item, index) => ({
                    id: text(item.id) || "nav-" + (index + 1),
                    label: text(item.label)
                })),
            hero: {
                eyebrow: text(pick(hero, heroBase, "eyebrow")),
                greeting: text(pick(hero, heroBase, "greeting")),
                name: text(pick(hero, heroBase, "name")),
                headline: text(pick(hero, heroBase, "headline")),
                description: text(pick(hero, heroBase, "description")),
                buttons: pickArray(hero, heroBase, "buttons")
                    .filter(button => button && typeof button === "object")
                    .map(button => ({
                        label: text(button.label),
                        href: text(button.href),
                        icon: text(button.icon),
                        style: button.style === "primary" ? "primary" : "secondary"
                    })),
                photoLight: text(pick(hero, heroBase, "photoLight")),
                photoLightHover: text(pick(hero, heroBase, "photoLightHover")),
                photoDark: text(pick(hero, heroBase, "photoDark")),
                photoDarkHover: text(pick(hero, heroBase, "photoDarkHover"))
            },
            about: {
                label: text(pick(about, aboutBase, "label")),
                title: text(pick(about, aboutBase, "title")),
                subtitle: text(pick(about, aboutBase, "subtitle")),
                paragraphs: pickArray(about, aboutBase, "paragraphs")
                    .map(text)
                    .filter(Boolean),
                birthday: text(pick(about, aboutBase, "birthday")),
                detailLabels: {
                    location: text(pick(detailLabels, detailBase, "location")),
                    email: text(pick(detailLabels, detailBase, "email")),
                    birthday: text(pick(detailLabels, detailBase, "birthday")),
                    status: text(pick(detailLabels, detailBase, "status")),
                    repos: text(pick(detailLabels, detailBase, "repos"))
                }
            },
            sections: normalizedSections,
            skills: pickArray(content, fallback, "skills")
                .filter(item => item && typeof item === "object")
                .map((item, index) => ({
                    id: text(item.id) || "skill-" + (index + 1),
                    icon: text(item.icon) || DEFAULT_ICON,
                    title: text(item.title),
                    tags: Array.isArray(item.tags)
                        ? item.tags.map(text).filter(Boolean)
                        : []
                })),
            education: pickArray(content, fallback, "education")
                .filter(item => item && typeof item === "object")
                .map((item, index) => ({
                    id: text(item.id) || "education-" + (index + 1),
                    date: text(item.date),
                    school: text(item.school),
                    title: text(item.title),
                    description: text(item.description)
                })),
            learning: pickArray(content, fallback, "learning")
                .filter(item => item && typeof item === "object")
                .map((item, index) => ({
                    id: text(item.id) || "learning-" + (index + 1),
                    icon: text(item.icon) || DEFAULT_ICON,
                    title: text(item.title),
                    description: text(item.description),
                    status: text(item.status)
                })),
            certificates: pickArray(content, fallback, "certificates")
                .map((item, index) => {
                    if (typeof item === "string") {
                        return {
                            id: "certificate-" + (index + 1),
                            title: item
                                .split(/[\\/]/)
                                .pop()
                                .replace(/\.[^.]+$/, "")
                                .replace(/[-_]+/g, " ")
                                .trim(),
                            image: item,
                            url: ""
                        };
                    }

                    return item && typeof item === "object"
                        ? {
                            id: text(item.id) || "certificate-" + (index + 1),
                            title: text(item.title),
                            image: text(item.image),
                            url: text(item.url)
                        }
                        : null;
                })
                .filter(Boolean),
            projects: pickArray(content, fallback, "projects")
                .filter(project => project && typeof project === "object")
                .map((project, index) => ({
                    id: text(project.id) || "project-" + (index + 1),
                    section: project.section === "academic" ? "academic" : "featured",
                    icon: text(project.icon) || DEFAULT_ICON,
                    title: text(project.title),
                    type: text(project.type),
                    status: text(project.status),
                    description: text(project.description),
                    image: text(project.image),
                    tech: Array.isArray(project.tech)
                        ? project.tech.map(text).filter(Boolean)
                        : [],
                    link: text(project.link),
                    linkLabel: text(project.linkLabel),
                    repo: text(project.repo),
                    repoLabel: text(project.repoLabel),
                    contributors: Array.isArray(project.contributors)
                        ? project.contributors.map(String)
                        : []
                })),
            people: pickArray(content, fallback, "people")
                .filter(person => person && typeof person === "object")
                .map((person, index) => ({
                    id: text(person.id) || "person-" + (index + 1),
                    name: text(person.name),
                    url: text(person.url),
                    label: text(person.label),
                    icon: text(person.icon) || "fab fa-github",
                    avatarImage: text(person.avatarImage)
                })),
            contacts: {
                location: text(pick(contacts, contactsBase, "location")),
                status: text(pick(contacts, contactsBase, "status")),
                emails: pickArray(contacts, contactsBase, "emails")
                    .map(text)
                    .filter(Boolean),
                socials: pickArray(contacts, contactsBase, "socials")
                    .filter(social => social && typeof social === "object")
                    .map((social, index) => ({
                        id: text(social.id) || "social-" + (index + 1),
                        label: text(social.label),
                        url: text(social.url),
                        icon: text(social.icon) || "fas fa-link",
                        hero: social.hero !== false,
                        footer: social.footer !== false
                    }))
            },
            logos: pickArray(content, fallback, "logos")
                .filter(logo => logo && typeof logo === "object")
                .map((logo, index) => ({
                    id: text(logo.id) || "logo-" + (index + 1),
                    name: text(logo.name),
                    url: text(logo.url),
                    image: text(logo.image)
                }))
        };
    }

    function loadDraft() {
        try {
            const raw = localStorage.getItem(DRAFT_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function persistDraft() {
        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
            setSaveState("Draft saved in this browser");
        } catch (error) {
            setSaveState("Draft is too large to autosave", true);
        }
    }

    function scheduleSave() {
        clearTimeout(saveTimer);

        saveTimer = setTimeout(persistDraft, 300);
    }

    function setSaveState(message, isError) {
        const node = $("saveState");

        if (!node) return;

        node.textContent = message;
        node.classList.toggle("error", Boolean(isError));
    }

    function el(tag, className, content) {
        const node = document.createElement(tag);

        if (className) node.className = className;
        if (content) node.textContent = content;

        return node;
    }

    function slugify(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 60);
    }

    function makeId(prefix, title, items) {
        const base = slugify(title) || prefix;
        const taken = new Set(items.map(item => item.id));
        let id = base;
        let number = 2;

        while (taken.has(id)) {
            id = base + "-" + number;
            number++;
        }

        return id;
    }

    function splitTags(value) {
        return String(value || "")
            .split(/[,\n]/)
            .map(item => item.trim())
            .filter(Boolean);
    }

    function imageSource(value) {
        const url = text(value);

        if (!url) return "";
        if (/^data:image\//i.test(url)) return url;
        if (/^https?:\/\//i.test(url)) return url;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return url;

        return "";
    }

    function toast(message, type, duration) {
        const node = $("toast");

        if (!node) return;

        node.textContent = message;
        node.className = "toast show " + (type || "success");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            node.className = "toast " + (type || "success");
        }, duration || 3500);
    }

    function moveItem(items, index, delta) {
        const target = index + delta;

        if (target < 0 || target >= items.length) return false;

        const item = items.splice(index, 1)[0];

        items.splice(target, 0, item);

        return true;
    }

    function actionButton(label, icon, handler, disabled, variant) {
        const button = document.createElement("button");
        const iconNode = document.createElement("i");

        button.type = "button";
        button.className = "icon-btn" + (variant ? " " + variant : "");
        button.title = label;
        button.setAttribute("aria-label", label);
        button.disabled = Boolean(disabled);

        iconNode.className = "fas " + icon;

        button.appendChild(iconNode);
        button.addEventListener("click", event => {
            event.stopPropagation();
            handler();
        });

        return button;
    }

    function makeListItem(options) {
        const item = el("div", "item");

        if (options.editing) item.classList.add("editing");

        const thumb = imageSource(options.thumb);

        if (thumb) {
            const image = document.createElement("img");

            image.className = "item-thumb";
            image.src = thumb;
            image.alt = "";

            item.appendChild(image);
        }

        const info = el("div", "item-info");

        info.appendChild(el("strong", "", options.title || "Untitled"));
        info.appendChild(el("span", "item-meta", options.meta || ""));

        item.appendChild(info);

        const actions = el("div", "item-actions");

        actions.appendChild(actionButton(
            "Move up",
            "fa-arrow-up",
            () => options.onMove(-1),
            options.index === 0
        ));

        actions.appendChild(actionButton(
            "Move down",
            "fa-arrow-down",
            () => options.onMove(1),
            options.index === options.total - 1
        ));

        actions.appendChild(actionButton("Edit", "fa-pen", options.onEdit));
        actions.appendChild(actionButton(
            "Delete",
            "fa-trash",
            options.onDelete,
            false,
            "danger"
        ));

        item.appendChild(actions);

        item.addEventListener("click", options.onEdit);

        return item;
    }

    function renderProjectList() {
        const list = $("projectList");

        if (!list) return;

        list.innerHTML = "";

        if (!state.projects.length) {
            list.appendChild(el(
                "p",
                "empty",
                "No projects yet. Click New to add one."
            ));
            return;
        }

        state.projects.forEach((project, index) => {
            const meta = [
                project.section === "academic" ? "Academic" : "Featured",
                project.type
            ].filter(Boolean).join(" \u2022 ");

            list.appendChild(makeListItem({
                title: project.title || "Untitled project",
                meta: meta,
                index: index,
                total: state.projects.length,
                editing: editing.project === project.id,
                onMove: delta => {
                    if (moveItem(state.projects, index, delta)) {
                        persistDraft();
                        renderProjectList();
                    }
                },
                onEdit: () => editProject(project.id),
                onDelete: () => deleteProject(project.id)
            }));
        });
    }

    function renderPersonList() {
        const list = $("personList");

        if (!list) return;

        list.innerHTML = "";

        if (!state.people.length) {
            list.appendChild(el(
                "p",
                "empty",
                "No people yet. Add someone so they can appear as a contributor."
            ));
            return;
        }

        state.people.forEach((person, index) => {
            list.appendChild(makeListItem({
                title: person.name || "Unnamed person",
                meta: person.url || person.label || "No link",
                thumb: person.avatarImage,
                index: index,
                total: state.people.length,
                editing: editing.person === person.id,
                onMove: delta => {
                    if (moveItem(state.people, index, delta)) {
                        persistDraft();
                        renderPersonList();
                    }
                },
                onEdit: () => editPerson(person.id),
                onDelete: () => deletePerson(person.id)
            }));
        });
    }

    function renderLogoList() {
        const list = $("logoList");

        if (!list) return;

        list.innerHTML = "";

        if (!state.logos.length) {
            list.appendChild(el(
                "p",
                "empty",
                "No logos yet. The logo strip stays hidden until you add one."
            ));
            return;
        }

        state.logos.forEach((logo, index) => {
            list.appendChild(makeListItem({
                title: logo.name || "Unnamed logo",
                meta: logo.url || (logo.image ? "Embedded image" : "No image"),
                thumb: logo.image,
                index: index,
                total: state.logos.length,
                editing: editing.logo === logo.id,
                onMove: delta => {
                    if (moveItem(state.logos, index, delta)) {
                        persistDraft();
                        renderLogoList();
                    }
                },
                onEdit: () => editLogo(logo.id),
                onDelete: () => deleteLogo(logo.id)
            }));
        });
    }

    function readCheckedContributors() {
        return Array.from(
            document.querySelectorAll("#projectContributors input:checked")
        ).map(input => input.value);
    }

    function renderProjectContributors(selected) {
        const box = $("projectContributors");

        if (!box) return;

        const checked = Array.isArray(selected)
            ? selected
            : readCheckedContributors();

        box.innerHTML = "";

        if (!state.people.length) {
            box.appendChild(el(
                "p",
                "empty small",
                "No people yet. Add someone in the People tab first."
            ));
            return;
        }

        state.people.forEach(person => {
            const label = el("label", "check");
            const input = document.createElement("input");
            const name = el("span", "", person.name || "Unnamed person");

            input.type = "checkbox";
            input.value = person.id;
            input.checked = checked.includes(person.id);

            label.appendChild(input);
            label.appendChild(name);
            box.appendChild(label);
        });
    }

    function clearProjectForm() {
        editing.project = null;

        $("projectForm").reset();
        $("projectId").value = "";
        $("projectIcon").value = DEFAULT_ICON;
        $("projectRepo").value = "";
        $("projectRepoLabel").value = "";
        $("projectFormTitle").textContent = "New project";

        pendingProjectImage = "";
        updateProjectPreview();

        renderProjectContributors([]);
        renderProjectList();
    }

    function editProject(id) {
        const project = state.projects.find(item => item.id === id);

        if (!project) return;

        editing.project = project.id;

        $("projectId").value = project.id;
        $("projectTitle").value = project.title;
        $("projectSection").value = project.section;
        $("projectType").value = project.type;
        $("projectStatus").value = project.status;
        $("projectIcon").value = project.icon;
        $("projectDescription").value = project.description;
        pendingProjectImage = project.image;
        $("projectImageUrl").value = /^data:image\//i.test(project.image)
            ? ""
            : project.image;
        updateProjectPreview();
        $("projectTech").value = project.tech.join(", ");
        $("projectLink").value = project.link;
        $("projectLinkLabel").value = project.linkLabel;
        $("projectRepo").value = project.repo || "";
        $("projectRepoLabel").value = project.repoLabel || "";
        $("projectFormTitle").textContent = "Edit project";

        renderProjectContributors(project.contributors);
        renderProjectList();
    }

    function deleteProject(id) {
        const project = state.projects.find(item => item.id === id);

        if (!project) return;

        if (!confirm("Delete project \"" + (project.title || "Untitled") + "\"?")) {
            return;
        }

        state.projects = state.projects.filter(item => item.id !== id);

        if (editing.project === id) {
            clearProjectForm();
        }

        persistDraft();
        renderProjectList();
        toast("Project deleted");
    }

    function saveProject() {
        const title = $("projectTitle").value.trim();

        if (!title) {
            toast("A project needs a title.", "error");
            return;
        }

        const project = {
            id: editing.project || makeId("project", title, state.projects),
            section: $("projectSection").value === "academic"
                ? "academic"
                : "featured",
            icon: $("projectIcon").value.trim() || DEFAULT_ICON,
            title: title,
            type: $("projectType").value.trim(),
            status: $("projectStatus").value.trim(),
            description: $("projectDescription").value.trim(),
            image: pendingProjectImage,
            tech: splitTags($("projectTech").value),
            link: $("projectLink").value.trim(),
            linkLabel: $("projectLinkLabel").value.trim(),
            repo: $("projectRepo").value.trim(),
            repoLabel: $("projectRepoLabel").value.trim(),
            contributors: readCheckedContributors()
        };

        if (editing.project) {
            const index = state.projects.findIndex(
                item => item.id === editing.project
            );

            if (index !== -1) {
                state.projects[index] = project;
            } else {
                state.projects.push(project);
            }
        } else {
            state.projects.push(project);
        }

        editing.project = project.id;

        $("projectId").value = project.id;
        $("projectFormTitle").textContent = "Edit project";

        persistDraft();
        renderProjectList();
        renderProjectContributors(project.contributors);
        toast("Project saved");
    }

    function clearPersonForm() {
        editing.person = null;

        $("personForm").reset();
        $("personId").value = "";
        $("personFormTitle").textContent = "New person";

        pendingPersonImage = "";

        updatePersonPreview();
        renderPersonList();
    }

    function editPerson(id) {
        const person = state.people.find(item => item.id === id);

        if (!person) return;

        editing.person = person.id;
        pendingPersonImage = person.avatarImage;

        $("personId").value = person.id;
        $("personName").value = person.name;
        $("personUrl").value = person.url;
        $("personLabel").value = person.label;
        $("personIcon").value = person.icon;
        $("personImageUrl").value = /^data:image\//i.test(person.avatarImage)
            ? ""
            : person.avatarImage;
        $("personFormTitle").textContent = "Edit person";

        updatePersonPreview();
        renderPersonList();
    }

    function deletePerson(id) {
        const person = state.people.find(item => item.id === id);

        if (!person) return;

        if (!confirm(
            "Delete " + (person.name || "this person") +
            "? They will also be removed from every project's contributors."
        )) {
            return;
        }

        state.people = state.people.filter(item => item.id !== id);

        state.projects.forEach(project => {
            project.contributors = project.contributors.filter(
                contributorId => contributorId !== id
            );
        });

        if (editing.person === id) {
            clearPersonForm();
        }

        persistDraft();
        renderPersonList();
        renderProjectContributors();
        toast("Person deleted");
    }

    function savePerson() {
        const name = $("personName").value.trim();

        if (!name) {
            toast("A person needs a name.", "error");
            return;
        }

        const person = {
            id: editing.person || makeId("person", name, state.people),
            name: name,
            url: $("personUrl").value.trim(),
            label: $("personLabel").value.trim(),
            icon: $("personIcon").value.trim() || "fab fa-github",
            avatarImage: pendingPersonImage
        };

        if (editing.person) {
            const index = state.people.findIndex(
                item => item.id === editing.person
            );

            if (index !== -1) {
                state.people[index] = person;
            } else {
                state.people.push(person);
            }
        } else {
            state.people.push(person);
        }

        editing.person = person.id;

        $("personId").value = person.id;
        $("personFormTitle").textContent = "Edit person";

        persistDraft();
        renderPersonList();
        renderProjectContributors();
        toast("Person saved");
    }

    function clearLogoForm() {
        editing.logo = null;

        $("logoForm").reset();
        $("logoId").value = "";
        $("logoFormTitle").textContent = "New logo";

        pendingLogoImage = "";

        updateLogoPreview();
        renderLogoList();
    }

    function editLogo(id) {
        const logo = state.logos.find(item => item.id === id);

        if (!logo) return;

        editing.logo = logo.id;
        pendingLogoImage = logo.image;

        $("logoId").value = logo.id;
        $("logoName").value = logo.name;
        $("logoUrl").value = logo.url;
        $("logoImageUrl").value = /^data:image\//i.test(logo.image)
            ? ""
            : logo.image;
        $("logoFormTitle").textContent = "Edit logo";

        updateLogoPreview();
        renderLogoList();
    }

    function deleteLogo(id) {
        const logo = state.logos.find(item => item.id === id);

        if (!logo) return;

        if (!confirm("Delete logo \"" + (logo.name || "Untitled") + "\"?")) {
            return;
        }

        state.logos = state.logos.filter(item => item.id !== id);

        if (editing.logo === id) {
            clearLogoForm();
        }

        persistDraft();
        renderLogoList();
        toast("Logo deleted");
    }

    function saveLogo() {
        const name = $("logoName").value.trim();
        const image = pendingLogoImage;

        if (!name && !image) {
            toast("Add a logo name, an image, or both.", "error");
            return;
        }

        const logo = {
            id: editing.logo || makeId("logo", name, state.logos),
            name: name,
            url: $("logoUrl").value.trim(),
            image: image
        };

        if (editing.logo) {
            const index = state.logos.findIndex(
                item => item.id === editing.logo
            );

            if (index !== -1) {
                state.logos[index] = logo;
            } else {
                state.logos.push(logo);
            }
        } else {
            state.logos.push(logo);
        }

        editing.logo = logo.id;

        $("logoId").value = logo.id;
        $("logoFormTitle").textContent = "Edit logo";

        persistDraft();
        renderLogoList();
        toast("Logo saved");
    }

    function renderContactsForm() {
        $("contactLocation").value = state.contacts.location;
        $("contactStatus").value = state.contacts.status;
        $("contactEmails").value = state.contacts.emails.join("\n");

        renderSocialRows();
    }

    function socialInput(field, placeholder, value, type) {
        const input = document.createElement("input");

        input.type = type || "text";
        input.placeholder = placeholder;
        input.value = value || "";
        input.dataset.field = field;

        return input;
    }

    function socialCheck(field, labelText, checked) {
        const label = el("label", "check compact");
        const input = document.createElement("input");
        const span = el("span", "", labelText);

        input.type = "checkbox";
        input.dataset.field = field;
        input.checked = checked;

        label.appendChild(input);
        label.appendChild(span);

        return label;
    }

    function renderSocialRows() {
        const wrap = $("socialRows");

        if (!wrap) return;

        wrap.innerHTML = "";

        if (!state.contacts.socials.length) {
            wrap.appendChild(el(
                "p",
                "empty small",
                "No social links yet. Click Add social."
            ));
            return;
        }

        state.contacts.socials.forEach((social, index) => {
            const row = el("div", "social-row");

            row.dataset.index = index;

            row.appendChild(socialInput("label", "Label", social.label));
            row.appendChild(socialInput("url", "https://...", social.url, "url"));
            row.appendChild(socialInput("icon", "fab fa-github", social.icon));
            row.appendChild(socialCheck("hero", "Hero", social.hero !== false));
            row.appendChild(socialCheck("footer", "Footer", social.footer !== false));

            const remove = actionButton("Remove", "fa-xmark", () => {
                state.contacts.socials.splice(index, 1);
                persistDraft();
                renderSocialRows();
                toast("Social link removed");
            }, false, "danger");

            row.appendChild(remove);
            wrap.appendChild(row);
        });
    }

    function updateProjectPreview() {
        setPreview("projectImagePreview", pendingProjectImage, "Project picture preview");
    }

    function updatePersonPreview() {
        setPreview("personImagePreview", pendingPersonImage, "Avatar preview");
    }

    function updateLogoPreview() {
        setPreview("logoImagePreview", pendingLogoImage, "Logo preview");
    }

    function setPreview(id, value, alt) {
        const preview = $(id);

        if (!preview) return;

        preview.innerHTML = "";

        const src = imageSource(value);

        if (!src) {
            preview.appendChild(el("span", "preview-empty", "No image"));
            return;
        }

        const image = document.createElement("img");

        image.src = src;
        image.alt = alt;

        image.addEventListener("error", () => {
            preview.innerHTML = "";
            preview.appendChild(el(
                "span",
                "preview-empty",
                "Image could not be loaded"
            ));
        });

        preview.appendChild(image);
    }

    function resizeImage(file, maxSize) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type || !file.type.startsWith("image/")) {
                reject(new Error("Please choose an image file."));
                return;
            }

            const reader = new FileReader();

            reader.onerror = () => reject(new Error("Could not read that file."));

            reader.onload = () => {
                const image = new Image();

                image.onerror = () => reject(new Error("Could not load that image."));

                image.onload = () => {
                    const scale = Math.min(
                        1,
                        maxSize / Math.max(image.width, image.height)
                    );
                    const canvas = document.createElement("canvas");

                    canvas.width = Math.max(1, Math.round(image.width * scale));
                    canvas.height = Math.max(1, Math.round(image.height * scale));

                    canvas.getContext("2d").drawImage(
                        image,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    try {
                        resolve(canvas.toDataURL("image/png"));
                    } catch (error) {
                        reject(new Error("Could not process that image."));
                    }
                };

                image.src = reader.result;
            };

            reader.readAsDataURL(file);
        });
    }

    function buildContentSource() {
        const json = JSON.stringify(state, null, 4);

        return [
            "/*",
            " * Site content for Clyde's Profile.",
            " *",
            " * Generated by admin.html on " + new Date().toISOString() + ".",
            " * Publish or export this file to update content.js in the repo.",
            " */",
            "window.SITE_CONTENT = " + json + ";",
            ""
        ].join("\n");
    }

    function loadPublishConfig() {
        try {
            const saved = JSON.parse(localStorage.getItem(PUBLISH_KEY) || "{}");

            return Object.assign({}, PUBLISH_DEFAULTS, saved);
        } catch (error) {
            return Object.assign({}, PUBLISH_DEFAULTS);
        }
    }

    function savePublishConfig(config) {
        try {
            localStorage.setItem(PUBLISH_KEY, JSON.stringify(config));
        } catch (error) {
            // Publishing still works for this session if storage is unavailable.
        }
    }

    function encodeBase64(value) {
        const bytes = new TextEncoder().encode(value);
        let binary = "";

        for (let index = 0; index < bytes.length; index += 0x8000) {
            binary += String.fromCharCode.apply(
                null,
                bytes.subarray(index, index + 0x8000)
            );
        }

        return btoa(binary);
    }

    function setPublishStatus(message, type) {
        const node = $("publishStatus");

        if (!node) return;

        node.textContent = message;
        node.className = "publish-status" + (type ? " " + type : "");
    }

    function openPublishModal() {
        const config = loadPublishConfig();

        $("publishRepo").value = config.repo;
        $("publishBranch").value = config.branch;
        $("publishPath").value = config.path;
        $("publishToken").value = config.token;

        setPublishStatus("");
        $("publishModal").hidden = false;
        $("publishToken").focus();
    }

    function closePublishModal() {
        $("publishModal").hidden = true;
        setPublishStatus("");
    }

    function publishConfigFromForm() {
        const repo = $("publishRepo").value.trim();
        const branch = $("publishBranch").value.trim();
        const path = $("publishPath").value.trim().replace(/^\/+/, "");
        const token = $("publishToken").value.trim();

        if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) {
            throw new Error("Repository must look like owner/repo.");
        }

        if (!branch) {
            throw new Error("Add a branch name.");
        }

        if (!path) {
            throw new Error("Add the file path, for example content.js.");
        }

        if (!token) {
            throw new Error("Paste a GitHub token first.");
        }

        return { repo: repo, branch: branch, path: path, token: token };
    }

    async function githubError(response) {
        let message = "GitHub returned " + response.status + ".";

        try {
            const data = await response.json();

            if (data && data.message) {
                message = data.message;
            }
        } catch (error) {
            // Keep the status fallback when GitHub sends no JSON body.
        }

        if (response.status === 401) {
            return "GitHub rejected the token. Check it and try again.";
        }

        if (response.status === 403) {
            return "The token does not have write access to this repo.";
        }

        if (response.status === 404) {
            return "Repo, branch, or token scope was not found.";
        }

        if (response.status === 409) {
            return "The file changed on GitHub. Try publishing again.";
        }

        return message;
    }

    async function publishContent() {
        let config;

        try {
            config = publishConfigFromForm();
        } catch (error) {
            setPublishStatus(error.message, "error");
            toast(error.message, "error");
            return;
        }

        savePublishConfig(config);

        const submit = $("publishSubmit");
        const fileUrl = "https://api.github.com/repos/" + config.repo +
            "/contents/" +
            config.path.split("/").map(encodeURIComponent).join("/");
        const headers = {
            Authorization: "Bearer " + config.token,
            Accept: "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json"
        };

        submit.disabled = true;
        submit.innerHTML =
            '<i class="fas fa-spinner fa-spin"></i> Publishing';
        setPublishStatus("Uploading content.js to GitHub...");

        try {
            let sha = "";
            const current = await fetch(
                fileUrl + "?ref=" + encodeURIComponent(config.branch),
                { headers: headers }
            );

            if (current.status === 200) {
                const data = await current.json();

                sha = data.sha || "";
            } else if (current.status !== 404) {
                throw new Error(await githubError(current));
            }

            const body = {
                message: "Update content.js from admin",
                content: encodeBase64(buildContentSource()),
                branch: config.branch
            };

            if (sha) {
                body.sha = sha;
            }

            const response = await fetch(fileUrl, {
                method: "PUT",
                headers: headers,
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                throw new Error(await githubError(response));
            }

            setPublishStatus(
                "Published. Netlify will redeploy after the commit lands.",
                "success"
            );
            setSaveState("Published to GitHub");
            toast(
                "Published to GitHub. Netlify is redeploying.",
                "success",
                6000
            );

            setTimeout(closePublishModal, 2200);
        } catch (error) {
            setPublishStatus(error.message || "Publish failed.", "error");
            toast(error.message || "Publish failed.", "error", 7000);
        } finally {
            submit.disabled = false;
            submit.innerHTML =
                '<i class="fas fa-cloud-arrow-up"></i> Publish now';
        }
    }

    function exportContent() {
        const output = buildContentSource();
        const blob = new Blob([output], {
            type: "text/javascript;charset=utf-8"
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "content.js";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

        setSaveState("Exported \u2014 replace content.js in the repo");

        toast(
            "content.js downloaded. Replace the file in your repo and commit it.",
            "success",
            6000
        );
    }

    function parseContentFile(value) {
        try {
            return JSON.parse(value);
        } catch (error) {
            // Fall through to the content.js wrapper.
        }

        const start = value.indexOf("{");
        const end = value.lastIndexOf("}");

        if (start === -1 || end <= start) return null;

        try {
            return JSON.parse(value.slice(start, end + 1));
        } catch (error) {
            return null;
        }
    }

    function importContent(file) {
        if (!file) return;

        const reader = new FileReader();

        reader.onerror = () => toast("Could not read that file.", "error");

        reader.onload = () => {
            const parsed = parseContentFile(String(reader.result || ""));

            if (!parsed) {
                toast("That file is not valid content.js or JSON.", "error");
                return;
            }

            if (!confirm("Replace the current draft with this imported content?")) {
                return;
            }

            state = normalize(parsed, embedded);
            editing = { project: null, person: null, logo: null };

            persistDraft();
            renderAll();
            clearProjectForm();
            clearPersonForm();
            clearLogoForm();

            toast("Content imported");
        };

        reader.readAsText(file);
    }

    function getPath(obj, path) {
        return path.split(".").reduce((value, key) => {
            return value && typeof value === "object" ? value[key] : undefined;
        }, obj);
    }

    function setPath(obj, path, value) {
        const keys = path.split(".");
        let target = obj;

        for (let index = 0; index < keys.length - 1; index++) {
            const key = keys[index];

            if (!target[key] || typeof target[key] !== "object") {
                target[key] = {};
            }

            target = target[key];
        }

        target[keys[keys.length - 1]] = value;
    }

    function renderBoundFields() {
        document.querySelectorAll("[data-path]").forEach(input => {
            const value = getPath(state, input.dataset.path);

            if (input.type === "checkbox") {
                input.checked = Boolean(value);
            } else if (Array.isArray(value)) {
                const separator = input.dataset.format === "blocks"
                    ? "\n\n"
                    : input.dataset.format === "tags"
                        ? ", "
                        : "\n";

                input.value = value.join(separator);
            } else {
                input.value = value == null ? "" : String(value);
            }
        });
    }

    function bindBoundFields() {
        ["siteForm", "heroForm", "aboutForm", "headingsForm"].forEach(id => {
            $(id).addEventListener("submit", event => event.preventDefault());
        });

        document.addEventListener("input", event => {
            const input = event.target.closest("[data-path]");

            if (!input) return;

            const format = input.dataset.format;
            let value = input.value;

            if (format === "blocks") {
                value = value
                    .split(/\r?\n\s*\r?\n/)
                    .map(text)
                    .filter(Boolean);
            } else if (format === "tags") {
                value = splitTags(value);
            } else if (format === "lines") {
                value = value
                    .split(/\r?\n/)
                    .map(text)
                    .filter(Boolean);
            }

            setPath(state, input.dataset.path, value);
            scheduleSave();
        });
    }

    function renderSimpleRows(containerId, items, fields) {
        const wrap = $(containerId);

        if (!wrap) return;

        wrap.innerHTML = "";

        if (!items.length) {
            wrap.appendChild(el("p", "empty small", "Nothing added yet. Click Add."));
            return;
        }

        items.forEach((item, index) => {
            const row = el("div", "social-row flex-row");

            row.dataset.index = index;

            fields.forEach(field => {
                let input;

                if (field.options) {
                    input = document.createElement("select");

                    field.options.forEach(option => {
                        const choice = document.createElement("option");

                        choice.value = option.value;
                        choice.textContent = option.label;
                        input.appendChild(choice);
                    });
                } else {
                    input = document.createElement("input");

                    input.type = "text";
                    input.placeholder = field.placeholder || "";

                    if (field.list) {
                        input.setAttribute("list", field.list);
                    }
                }

                input.dataset.field = field.key;
                input.value = item[field.key] == null
                    ? ""
                    : String(item[field.key]);

                row.appendChild(input);
            });

            row.appendChild(actionButton(
                "Remove",
                "fa-xmark",
                () => {
                    items.splice(index, 1);
                    persistDraft();
                    renderSimpleRows(containerId, items, fields);
                    toast("Entry removed");
                },
                false,
                "danger"
            ));

            wrap.appendChild(row);
        });
    }

    const NAV_FIELDS = [
        { key: "label", placeholder: "Label" },
        { key: "id", placeholder: "about", list: "sectionIdOptions" }
    ];

    const HERO_BUTTON_FIELDS = [
        { key: "label", placeholder: "Button text" },
        { key: "href", placeholder: "#projects" },
        { key: "icon", placeholder: "fas fa-arrow-right" },
        {
            key: "style",
            options: [
                { value: "secondary", label: "Secondary" },
                { value: "primary", label: "Primary" }
            ]
        }
    ];

    const HERO_PHOTOS = [
        { key: "photoLight", label: "Light photo" },
        { key: "photoLightHover", label: "Light hover photo" },
        { key: "photoDark", label: "Dark photo" },
        { key: "photoDarkHover", label: "Dark hover photo" }
    ];

    function setupCollection(config) {
        let editingId = null;
        let pendingImage = "";

        const form = $(config.formId);
        const list = $(config.listId);
        const titleNode = $(config.titleId);
        const fields = Array.from(form.querySelectorAll("[data-cfield]"));
        const items = () => state[config.key];

        function writeForm(item) {
            fields.forEach(input => {
                const key = input.dataset.cfield;
                const defaultValue = config.defaults
                    ? config.defaults()[key]
                    : "";

                if (key === "id") {
                    input.value = item ? item.id : "";
                    return;
                }

                if (key === "image" && config.image) {
                    const value = item ? text(item.image) : "";

                    input.value = /^data:image\//i.test(value) ? "" : value;
                    return;
                }

                const value = item
                    ? item[key]
                    : defaultValue;

                if (Array.isArray(value)) {
                    input.value = value.join(
                        input.dataset.format === "tags" ? ", " : "\n"
                    );
                } else {
                    input.value = value == null ? "" : String(value);
                }
            });

            if (config.image) {
                pendingImage = item ? text(item.image) : "";
                setPreview(
                    config.image.preview,
                    pendingImage,
                    config.label + " preview"
                );
            }
        }

        function readForm() {
            const item = {};

            fields.forEach(input => {
                const key = input.dataset.cfield;

                if (key === "id") return;
                if (key === "image" && config.image) {
                    item.image = pendingImage;
                    return;
                }

                let value = text(input.value);

                if (input.dataset.format === "tags") {
                    value = splitTags(value);
                }

                item[key] = value;
            });

            if (config.image) {
                item.image = pendingImage;
            }

            return item;
        }

        function clear() {
            editingId = null;
            form.reset();
            titleNode.textContent = "New " + config.label;
            writeForm(null);
            renderList();
        }

        function renderList() {
            list.innerHTML = "";

            if (!items().length) {
                list.appendChild(el("p", "empty", config.emptyText));
                return;
            }

            items().forEach((item, index) => {
                list.appendChild(makeListItem({
                    title: config.itemTitle(item),
                    meta: config.itemMeta ? config.itemMeta(item) : "",
                    thumb: config.image ? item.image : "",
                    index: index,
                    total: items().length,
                    editing: editingId === item.id,
                    onMove: delta => {
                        if (moveItem(items(), index, delta)) {
                            persistDraft();
                            renderList();
                        }
                    },
                    onEdit: () => edit(item.id),
                    onDelete: () => remove(item.id)
                }));
            });
        }

        function edit(id) {
            const item = items().find(entry => entry.id === id);

            if (!item) return;

            editingId = item.id;
            titleNode.textContent = "Edit " + config.label;
            writeForm(item);
            renderList();
        }

        function remove(id) {
            const item = items().find(entry => entry.id === id);

            if (!item) return;

            if (!confirm(
                "Delete " + config.label + " \"" +
                (config.itemTitle(item) || "Untitled") + "\"?"
            )) {
                return;
            }

            state[config.key] = items().filter(entry => entry.id !== id);

            if (editingId === id) {
                clear();
            }

            persistDraft();
            renderList();
            toast(config.label + " deleted");
        }

        function save() {
            const item = readForm();

            if (config.validate && !config.validate(item)) {
                toast(config.validateError || "Please fill in the required fields.", "error");
                return;
            }

            item.id = editingId || makeId(
                config.prefix,
                config.idSource ? config.idSource(item) : item.title,
                items()
            );

            if (editingId) {
                const index = items().findIndex(entry => entry.id === editingId);

                if (index >= 0) {
                    items()[index] = item;
                }
            } else {
                items().push(item);
            }

            persistDraft();
            clear();
            toast(config.label + " saved");
        }

        function bind() {
            $(config.newId).addEventListener("click", () => {
                clear();
                const first = form.querySelector("input:not([type=hidden])");
                if (first) first.focus();
            });

            $(config.cancelId).addEventListener("click", clear);

            form.addEventListener("submit", event => {
                event.preventDefault();
                save();
            });

            if (config.image) {
                const image = config.image;

                $(image.urlInput).addEventListener("input", event => {
                    const value = event.target.value.trim();
                    if (/^data:image\//i.test(value)) return;

                    pendingImage = value;
                    setPreview(image.preview, pendingImage, config.label + " preview");
                });

                $(image.fileInput).addEventListener("change", async event => {
                    const file = event.target.files && event.target.files[0];

                    if (!file) return;

                    try {
                        pendingImage = await resizeImage(file, image.maxSize);
                        $(image.urlInput).value = "";
                        setPreview(
                            image.preview,
                            pendingImage,
                            config.label + " preview"
                        );
                        toast(config.label + " image ready. Click Save.");
                    } catch (error) {
                        toast(error.message || "Could not process that image.", "error");
                    }

                    event.target.value = "";
                });

                $(image.clear).addEventListener("click", () => {
                    pendingImage = "";
                    $(image.urlInput).value = "";
                    setPreview(image.preview, "", config.label + " preview");
                });
            }
        }

        return { clear: clear, bind: bind };
    }

    const collections = [
        {
            key: "skills",
            prefix: "skill",
            label: "category",
            listId: "skillList",
            formId: "skillForm",
            titleId: "skillFormTitle",
            newId: "newSkill",
            cancelId: "cancelSkill",
            emptyText: "No skill categories yet. Click New to add one.",
            itemTitle: item => item.title || "Untitled category",
            itemMeta: item => item.tags.join(", "),
            defaults: () => ({ icon: DEFAULT_ICON, title: "", tags: [] }),
            validate: item => Boolean(item.title),
            validateError: "A category needs a title."
        },
        {
            key: "education",
            prefix: "education",
            label: "entry",
            listId: "educationList",
            formId: "educationForm",
            titleId: "educationFormTitle",
            newId: "newEducation",
            cancelId: "cancelEducation",
            emptyText: "No education entries yet. Click New to add one.",
            itemTitle: item => item.school || "Untitled school",
            itemMeta: item => [item.date, item.title].filter(Boolean).join(" \u2022 "),
            defaults: () => ({ date: "", school: "", title: "", description: "" }),
            validate: item => Boolean(item.school),
            validateError: "An entry needs a school name.",
            idSource: item => item.school
        },
        {
            key: "learning",
            prefix: "learning",
            label: "card",
            listId: "learningList",
            formId: "learningForm",
            titleId: "learningFormTitle",
            newId: "newLearning",
            cancelId: "cancelLearning",
            emptyText: "No learning cards yet. Click New to add one.",
            itemTitle: item => item.title || "Untitled card",
            itemMeta: item => item.status,
            defaults: () => ({ icon: DEFAULT_ICON, title: "", description: "", status: "" }),
            validate: item => Boolean(item.title),
            validateError: "A card needs a title."
        },
        {
            key: "certificates",
            prefix: "certificate",
            label: "certificate",
            listId: "certificateList",
            formId: "certificateForm",
            titleId: "certificateFormTitle",
            newId: "newCertificate",
            cancelId: "cancelCertificate",
            emptyText: "No certificates yet. Click New to add one.",
            itemTitle: item => item.title || "Untitled certificate",
            itemMeta: item => item.url || (item.image ? "Image attached" : "No image"),
            defaults: () => ({ title: "", image: "", url: "" }),
            validate: item => Boolean(item.title || item.image),
            validateError: "A certificate needs a title or an image.",
            idSource: item => item.title || "certificate",
            image: {
                urlInput: "certificateImageUrl",
                fileInput: "certificateImageFile",
                preview: "certificateImagePreview",
                clear: "certificateImageClear",
                maxSize: 800
            }
        }
    ];

    function bindSimpleRows() {
        const targets = [
            {
                id: "navRows",
                items: () => state.navigation,
                fields: NAV_FIELDS,
                blank: () => ({ id: "", label: "" }),
                message: "Navigation link added"
            },
            {
                id: "heroButtonRows",
                items: () => state.hero.buttons,
                fields: HERO_BUTTON_FIELDS,
                blank: () => ({
                    label: "",
                    href: "#",
                    icon: "",
                    style: "secondary"
                }),
                message: "Hero button added"
            }
        ];

        targets.forEach(target => {
            const wrap = $(target.id);

            const onChange = event => {
                const input = event.target.closest("[data-field]");

                if (!input) return;

                const row = input.closest(".flex-row");

                if (!row) return;

                const item = target.items()[Number(row.dataset.index)];

                if (!item) return;

                item[input.dataset.field] = input.value;
                scheduleSave();
            };

            wrap.addEventListener("input", onChange);
            wrap.addEventListener("change", onChange);

            $("add" + (target.id === "navRows" ? "Nav" : "HeroButton"))
                .addEventListener("click", () => {
                    target.items().push(target.blank());
                    persistDraft();
                    renderSimpleRows(target.id, target.items(), target.fields);
                    toast(target.message);
                });
        });
    }

    function bindHeroPhotos() {
        HERO_PHOTOS.forEach(photo => {
            const prefix = "hero" + photo.key.charAt(0).toUpperCase()
                + photo.key.slice(1);
            const urlInput = document.querySelector(
                '[data-path="hero.' + photo.key + '"]'
            );
            const fileInput = $(prefix + "File");
            const preview = $(prefix + "Preview");
            const clear = $(prefix + "Clear");

            urlInput.addEventListener("input", event => {
                setPreview(
                    preview.id,
                    event.target.value.trim(),
                    photo.label + " preview"
                );
            });

            fileInput.addEventListener("change", async event => {
                const file = event.target.files && event.target.files[0];

                if (!file) return;

                try {
                    state.hero[photo.key] = await resizeImage(file, 800);
                    urlInput.value = "";
                    setPreview(
                        preview.id,
                        state.hero[photo.key],
                        photo.label + " preview"
                    );
                    persistDraft();
                    toast(photo.label + " uploaded");
                } catch (error) {
                    toast(error.message || "Could not process that image.", "error");
                }

                event.target.value = "";
            });

            clear.addEventListener("click", () => {
                state.hero[photo.key] = "";
                urlInput.value = "";
                setPreview(preview.id, "", photo.label + " preview");
                persistDraft();
            });

            setPreview(preview.id, state.hero[photo.key], photo.label + " preview");
        });
    }

    const collectionEditors = {};

    function renderAll() {
        renderBoundFields();
        renderSimpleRows("navRows", state.navigation, NAV_FIELDS);
        renderSimpleRows("heroButtonRows", state.hero.buttons, HERO_BUTTON_FIELDS);
        renderProjectList();
        renderPersonList();
        renderLogoList();
        renderProjectContributors();
        renderContactsForm();
        collections.forEach(collection => {
            const editor = collectionEditors[collection.key];
            if (editor) editor.clear();
        });

        if ($("publishRepo") && !$("publishRepo").value) {
            const config = loadPublishConfig();

            $("publishRepo").value = config.repo;
            $("publishBranch").value = config.branch;
            $("publishPath").value = config.path;
            $("publishToken").value = config.token;
        }
    }

    function bindEvents() {
        $("lockBtn").addEventListener("click", lockAdmin);

        document.querySelectorAll(".tab").forEach(tab => {
            tab.addEventListener("click", () => {
                const name = tab.dataset.tab;

                document.querySelectorAll(".tab").forEach(item => {
                    item.classList.toggle("active", item === tab);
                });

                document.querySelectorAll(".tab-panel").forEach(panel => {
                    panel.classList.toggle(
                        "active",
                        panel.dataset.panel === name
                    );
                });
            });
        });

        $("projectForm").addEventListener("submit", event => {
            event.preventDefault();
            saveProject();
        });

        $("personForm").addEventListener("submit", event => {
            event.preventDefault();
            savePerson();
        });

        $("logoForm").addEventListener("submit", event => {
            event.preventDefault();
            saveLogo();
        });

        $("contactsForm").addEventListener("submit", event => {
            event.preventDefault();
            persistDraft();
            toast("Contacts saved");
        });

        $("newProject").addEventListener("click", () => {
            clearProjectForm();
            $("projectTitle").focus();
        });

        $("newPerson").addEventListener("click", () => {
            clearPersonForm();
            $("personName").focus();
        });

        $("newLogo").addEventListener("click", () => {
            clearLogoForm();
            $("logoName").focus();
        });

        $("cancelProject").addEventListener("click", clearProjectForm);
        $("cancelPerson").addEventListener("click", clearPersonForm);
        $("cancelLogo").addEventListener("click", clearLogoForm);

        $("exportBtn").addEventListener("click", exportContent);

        $("publishBtn").addEventListener("click", openPublishModal);
        $("publishClose").addEventListener("click", closePublishModal);
        $("publishCancel").addEventListener("click", closePublishModal);

        $("publishModal").addEventListener("click", event => {
            if (event.target === $("publishModal")) {
                closePublishModal();
            }
        });

        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && !$("publishModal").hidden) {
                closePublishModal();
            }
        });

        $("publishForm").addEventListener("submit", event => {
            event.preventDefault();
            publishContent();
        });

        $("publishForget").addEventListener("click", () => {
            const config = loadPublishConfig();

            config.token = "";
            $("publishToken").value = "";
            savePublishConfig(config);

            setPublishStatus("Token removed from this browser.", "success");
            toast("Token removed from this browser");
        });

        $("importBtn").addEventListener("click", () => {
            $("importFile").click();
        });

        $("importFile").addEventListener("change", event => {
            importContent(event.target.files && event.target.files[0]);
            event.target.value = "";
        });

        $("resetBtn").addEventListener("click", () => {
            if (!confirm(
                "Discard the draft saved in this browser and reload content.js?"
            )) {
                return;
            }

            localStorage.removeItem(DRAFT_KEY);
            location.reload();
        });

        $("addSocial").addEventListener("click", () => {
            state.contacts.socials.push({
                id: makeId("social", "", state.contacts.socials),
                label: "",
                url: "",
                icon: "fas fa-link",
                hero: true,
                footer: true
            });

            persistDraft();
            renderSocialRows();
            toast("Social link added");
        });

        $("socialRows").addEventListener("input", event => {
            const input = event.target.closest("[data-field]");

            if (!input) return;

            const row = input.closest(".social-row");

            if (!row) return;

            const social = state.contacts.socials[Number(row.dataset.index)];

            if (!social) return;

            const field = input.dataset.field;

            if (field === "hero" || field === "footer") {
                social[field] = input.checked;
            } else {
                social[field] = input.value;
            }

            scheduleSave();
        });

        ["contactLocation", "contactStatus", "contactEmails"].forEach(id => {
            $(id).addEventListener("input", () => {
                state.contacts.location = $("contactLocation").value;
                state.contacts.status = $("contactStatus").value;
                state.contacts.emails = $("contactEmails").value
                    .split(/\r?\n/)
                    .map(item => item.trim())
                    .filter(Boolean);

                scheduleSave();
            });
        });

        $("projectImageUrl").addEventListener("input", event => {
            const value = event.target.value.trim();

            if (/^data:image\//i.test(value)) return;

            pendingProjectImage = value;
            updateProjectPreview();
        });

        $("projectImageFile").addEventListener("change", async event => {
            const file = event.target.files && event.target.files[0];

            if (!file) return;

            try {
                pendingProjectImage = await resizeImage(file, 800);
                $("projectImageUrl").value = "";
                updateProjectPreview();
                toast("Project picture ready. Click Save project.");
            } catch (error) {
                toast(error.message || "Could not process that image.", "error");
            }

            event.target.value = "";
        });

        $("projectImageClear").addEventListener("click", () => {
            pendingProjectImage = "";
            $("projectImageUrl").value = "";
            updateProjectPreview();
        });

        $("personImageUrl").addEventListener("input", event => {
            const value = event.target.value.trim();

            if (/^data:image\//i.test(value)) return;

            pendingPersonImage = value;
            updatePersonPreview();
        });

        $("personImageFile").addEventListener("change", async event => {
            const file = event.target.files && event.target.files[0];

            if (!file) return;

            try {
                pendingPersonImage = await resizeImage(file, 192);
                $("personImageUrl").value = "";
                updatePersonPreview();
                toast("Avatar ready. Click Save person.");
            } catch (error) {
                toast(error.message || "Could not process that image.", "error");
            }

            event.target.value = "";
        });

        $("personImageClear").addEventListener("click", () => {
            pendingPersonImage = "";
            $("personImageUrl").value = "";
            updatePersonPreview();
        });

        $("logoImageUrl").addEventListener("input", event => {
            const value = event.target.value.trim();

            if (/^data:image\//i.test(value)) return;

            pendingLogoImage = value;
            updateLogoPreview();
        });

        $("logoImageFile").addEventListener("change", async event => {
            const file = event.target.files && event.target.files[0];

            if (!file) return;

            try {
                pendingLogoImage = await resizeImage(file, 256);
                $("logoImageUrl").value = "";
                updateLogoPreview();
                toast("Logo image ready. Click Save logo.");
            } catch (error) {
                toast(error.message || "Could not process that image.", "error");
            }

            event.target.value = "";
        });

        $("logoImageClear").addEventListener("click", () => {
            pendingLogoImage = "";
            $("logoImageUrl").value = "";
            updateLogoPreview();
        });
    }

    function isUnlocked() {
        try {
            return sessionStorage.getItem(UNLOCK_KEY) === "true";
        } catch (error) {
            return false;
        }
    }

    function fallbackHash(value) {
        let hash = 0x811c9dc5;

        for (let index = 0; index < value.length; index++) {
            hash ^= value.charCodeAt(index);
            hash = Math.imul(hash, 0x01000193);
        }

        return (hash >>> 0).toString(16).padStart(8, "0");
    }

    async function passwordMatches(value) {
        if (window.crypto && crypto.subtle) {
            try {
                const digest = await crypto.subtle.digest(
                    "SHA-256",
                    new TextEncoder().encode(value)
                );
                const hex = Array.from(
                    new Uint8Array(digest),
                    byte => byte.toString(16).padStart(2, "0")
                ).join("");

                return hex === PASSWORD_HASH;
            } catch (error) {
                return false;
            }
        }

        return fallbackHash(value) === PASSWORD_FALLBACK_HASH;
    }

    function setLoginError(message) {
        const error = $("loginError");

        error.textContent = message;
        error.hidden = !message;
    }

    function startAdmin() {
        if (adminStarted) return;

        adminStarted = true;

        collections.forEach(config => {
            collectionEditors[config.key] = setupCollection(config);
        });

        renderAll();
        clearProjectForm();
        clearPersonForm();
        clearLogoForm();
        bindBoundFields();
        bindSimpleRows();
        bindHeroPhotos();
        collections.forEach(config => {
            collectionEditors[config.key].bind();
        });
        bindEvents();

        setSaveState(
            draft
                ? "Draft loaded from this browser"
                : "Using content.js"
        );
    }

    function unlockAdmin() {
        try {
            sessionStorage.setItem(UNLOCK_KEY, "true");
        } catch (error) {
            // Session storage can be unavailable in private modes.
        }

        document.body.classList.remove("admin-locked");
        setLoginError("");
        startAdmin();
    }

    function lockAdmin() {
        try {
            sessionStorage.removeItem(UNLOCK_KEY);
        } catch (error) {
            // Nothing to clear.
        }

        location.reload();
    }

    function bindLogin() {
        $("loginForm").addEventListener("submit", async event => {
            event.preventDefault();

            const input = $("adminPassword");
            const submit = $("loginSubmit");
            const value = input.value;

            if (!value) {
                setLoginError("Enter the password.");
                input.focus();
                return;
            }

            submit.disabled = true;
            submit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking';

            const valid = await passwordMatches(value);

            submit.disabled = false;
            submit.innerHTML = '<i class="fas fa-unlock"></i> Unlock';

            if (!valid) {
                setLoginError("Incorrect password. Try again.");
                input.select();
                return;
            }

            input.value = "";
            unlockAdmin();
        });

        $("adminPassword").addEventListener("input", () => setLoginError(""));
    }

    document.addEventListener("DOMContentLoaded", () => {
        bindLogin();

        if (isUnlocked()) {
            startAdmin();
        } else {
            $("adminPassword").focus();
        }
    });
})();
