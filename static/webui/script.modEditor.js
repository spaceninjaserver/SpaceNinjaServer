function setSelectOptions(select, options, value) {
    select.replaceChildren(
        ...options.map(([optionValue, label]) =>
            Object.assign(document.createElement("option"), { value: optionValue, textContent: label })
        )
    );
    select.value = value;
}

function isIntInRange(x, min, max) {
    return Number.isInteger(x) && x >= min && x <= max;
}

function clampInt(x, min, max) {
    return Math.min(max, Math.max(min, Math.trunc(Number(x) || 0)));
}

function createStatCell(tagName, flex, className = "input-group-text justify-content-center") {
    const element = document.createElement(tagName);
    element.className = className;
    element.style.flex = flex;
    return element;
}
class ModEditor {
    constructor(itemMap, item, prefix) {
        this.itemMap = itemMap;
        this.item = item;
        this.prefix = prefix;
    }

    el(name) {
        return document.getElementById(this.prefix + "-" + name);
    }

    initCommon() {
        const input = this.el("fingerprint");
        input.classList.remove("is-invalid");
        input.onchange = () => {
            const text = input.value.trim();
            let fingerprint;
            for (const candidate of [text, '"' + text + '"']) {
                try {
                    let value = JSON.parse(candidate);
                    if (typeof value == "string") value = JSON.parse(value);
                    fingerprint = value;
                    break;
                } catch {}
            }
            const valid = typeof fingerprint == "object" && fingerprint !== null && !Array.isArray(fingerprint);
            input.classList.toggle("is-invalid", !valid);
            if (valid) {
                this.importFingerprint(fingerprint);
                this.refresh();
            }
        };
        this.onSubmit = () => this.submit();
        this.el("submit").onclick = this.onSubmit;
    }

    refresh() {
        this.render();
        const input = this.el("fingerprint");
        input.value = JSON.stringify(this.getFingerprint());
        input.classList.remove("is-invalid");

        const preview = this.el("preview");
        preview.replaceChildren();
        this.getPreviewLines().forEach((line, i) => {
            if (i == 0) {
                preview.appendChild(document.createElement("b")).textContent = line;
            } else {
                preview.append(document.createElement("br"), line);
            }
        });
    }

    renderStatList(name, list, canAdd, createRow) {
        const title = this.el(name + "Title");
        title.setAttribute("data-loc", title.getAttribute("data-loc").replace(/VAL=\d+/, `VAL=${list.length}`));
        title.innerHTML = replaceTextRefs(title.getAttribute("data-loc"));
        const slots = canAdd ? [...list, undefined] : list;
        this.el(name).replaceChildren(...slots.map((entry, index) => createRow(entry, index)));
    }

    createStatTypeSelect({ list, entry, index, key, options, newEntry }) {
        const select = document.createElement("select");
        select.className = "form-control";
        setSelectOptions(select, [["", ""], ...options], entry?.[key] ?? "");
        select.onchange = () => {
            if (!select.value) {
                list.splice(index, 1);
            } else if (entry) {
                entry[key] = select.value;
            } else {
                list.push(newEntry(select.value));
            }
            this.refresh();
        };
        return select;
    }

    submit() {
        const error = this.validate();
        if (error) {
            toast(loc(error), "danger");
            return;
        }
        const fingerprint = this.getFingerprint();
        revalidateAuthz().then(() => {
            this.send(fingerprint)
                .done(() => this.onSaved(fingerprint))
                .fail(res => toast(res.responseText, "danger"));
        });
    }

    send(fingerprint) {
        return $.post({
            url: "/custom/updateFingerprint?" + window.authz,
            contentType: "application/json",
            data: JSON.stringify({
                category: "Upgrades",
                oid: this.item.ItemId.$oid,
                action: "set",
                upgradeType: this.getUpgradeType(),
                upgradeFingerprint: fingerprint
            })
        });
    }

    getUpgradeType() {
        return undefined;
    }

    onSaved(fingerprint) {
        toast(loc("code_succChange"), "success");
        this.item.UpgradeFingerprint = JSON.stringify(fingerprint);
        inventory_data = undefined; // UI is up-to-date now, but subsequent updates will need to grab new data
    }
}

const RIVEN_INT_MAX = 0x3fffffff;
const rivenNumBuffsAtten = [0, 1, 0.66000003, 0.5, 0.40000001, 0.34999999];
const rivenNumBuffsCurseAtten = [0, 1, 0.33000001, 0.5, 1.25, 1.5];
const rivenPlaceholder = /\|(val|STAT\d+)\|/i;
const rivenPolarities = [
    "AP_ATTACK",
    "AP_DEFENSE",
    "AP_TACTIC",
    "AP_POWER",
    "AP_WARD",
    "AP_PRECEPT",
    "AP_UMBRA",
    "AP_UNIVERSAL",
    "AP_ANY"
];

const rivenGrades = [
    [9.5, "S"],
    [7.5, "A+"],
    [5.5, "A"],
    [3.5, "A-"],
    [1.5, "B+"],
    [-1.5, "B"],
    [-3.5, "B-"],
    [-5.5, "C+"],
    [-7.5, "C"],
    [-9.5, "C-"]
];
const rivenBaseCompats = {
    "/Lotus/Weapons/Tenno/Archwing/Primary/ArchGun": ["LotusArchgunRandomModRare"],
    "/Lotus/Weapons/Tenno/Melee/PlayerMeleeWeapon": [
        "PlayerMeleeWeaponRandomModRare",
        "LotusModularMeleeRandomModRare"
    ],
    "/Lotus/Weapons/Tenno/Pistol/LotusPistol": ["LotusPistolRandomModRare", "LotusModularPistolRandomModRare"],
    "/Lotus/Weapons/Tenno/Rifle/LotusRifle": ["LotusRifleRandomModRare"],
    "/Lotus/Weapons/Tenno/Shotgun/LotusShotgun": ["LotusShotgunRandomModRare"]
};

function rivenRollToFloat(value) {
    const f = value / RIVEN_INT_MAX;
    return f >= 0 && f <= 1 ? f : 0;
}

function rivenFloatToRoll(f) {
    return Math.round(Math.min(1, Math.max(0, f)) * RIVEN_INT_MAX);
}

function atCount(table, count) {
    return table[Math.min(count, table.length - 1)];
}

function getRivenStatValue(stat, isCurse, roll, fp, omegaAttenuation) {
    const numBuffs = fp.buffs.length;
    const numCurses = fp.curses.length;
    const rank = (fp.lvl ?? 0) + 1;
    const rollMultiplier = 0.9 + 0.2 * roll;
    const value = stat.value * 1.5 * omegaAttenuation * 10 * rollMultiplier * rank;
    if (isCurse) {
        return -value * atCount(rivenNumBuffsCurseAtten, numBuffs) * atCount(rivenNumBuffsAtten, numCurses);
    }
    return value * Math.pow(1.25, numCurses) * atCount(rivenNumBuffsAtten, numBuffs);
}

function rivenStatToDisplay(stat, value) {
    if (stat.reverseValueSymbol) value = -value;
    if (stat.tag.includes("FactionDamage")) return Math.round((1 + value) * 100) / 100;
    const placeholder = stat.label.match(rivenPlaceholder)?.[0];
    if (placeholder && stat.label.includes(placeholder + "%")) return Math.round(value * 1000) / 10;
    return Math.round(value * 100) / 100;
}

function stripRivenLabelTags(label) {
    return label.replace(/<[^>]*>/g, "");
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.substring(1);
}

function getRivenName(stats, buffs) {
    const getStat = tag => stats.find(x => x.tag == tag);
    buffs = buffs.filter(buff => getStat(buff.Tag));

    const maxValues = {};
    for (const buff of buffs) {
        maxValues[buff.Tag] = Math.max(maxValues[buff.Tag] ?? 0, buff.Value);
    }
    const sorted = [...buffs].sort((a, b) =>
        maxValues[a.Tag] == maxValues[b.Tag]
            ? getStat(a.Tag).value - getStat(b.Tag).value
            : maxValues[b.Tag] - maxValues[a.Tag]
    );

    const firstTag = sorted[0]?.Tag;
    const lastTag = sorted[sorted.length - 1]?.Tag;
    let name = "";
    for (const buff of sorted) {
        const stat = getStat(buff.Tag);
        if (buff.Tag == lastTag) {
            name += stat.suffix ?? "";
        } else if (buff.Tag == firstTag) {
            name += stat.prefix ?? "";
        } else {
            name += "-" + (stat.prefix ?? "");
        }
    }
    return capitalize(name);
}

function getRivenWeaponName(itemMap, compat) {
    if (compat in rivenBaseCompats) return loc("rivenEditor_any_" + compat.split("/").pop());
    return itemMap[compat]?.name ?? compat;
}

function getRivenWeaponChain(itemMap, compat) {
    const chain = [];
    for (let x = compat; x && !chain.includes(x); x = itemMap[x]?.parentName) chain.push(x);
    return chain;
}

class RivenEditor extends ModEditor {
    constructor(itemMap, rivenType, item) {
        super(itemMap, item, "rivenEditor");
        this.rivenType = itemMap[rivenType]?.riven
            ? rivenType
            : "/Lotus/Upgrades/Mods/Randomized/LotusRifleRandomModRare";
        this.setFingerprint(item?.UpgradeFingerprint ? JSON.parse(item.UpgradeFingerprint) : {});

        this.initStaticSelects();
        this.initSubmitButton();
        this.initCommon();
        this.initInputs();
        this.refresh();
    }

    initStaticSelects() {
        const rivenTypes = Object.values(this.itemMap)
            .filter(x => x.riven)
            .map(x => [x.uniqueName, x.name])
            .sort((a, b) => a[1].localeCompare(b[1]));
        setSelectOptions(this.el("type"), rivenTypes, this.rivenType);

        const polarities = rivenPolarities.map(x => [x, loc("rivenEditor_polarity_" + x)]);
        setSelectOptions(this.el("pol"), polarities, this.fp.pol);

        this.el("advancedTraitHint").innerHTML = icons.note;
    }

    initSubmitButton() {
        const submitButton = this.el("submit");
        if (this.item) {
            submitButton.textContent = loc("general_setButton");
            submitButton.removeAttribute("data-enabling-permission");
            submitButton.disabled = false;
        } else {
            submitButton.textContent = loc("general_addButton");
            applyEnablingPermission(submitButton, "addItems");
        }
    }

    importFingerprint(fingerprint) {
        const previous = this.fp;
        if (this.setFingerprint(fingerprint)) {
            toast(loc("rivenEditor_fixedEmptyStats"), "warning");
        }

        const fixed = this.fixFingerprint(previous);
        if (fixed.length != 0) {
            toast(loc("rivenEditor_fixedFields").split("|FIELDS|").join(fixed.map(loc).join(", ")), "warning");
        }

        if (!this.veiled) {
            const { compat } = this.fp;
            let types = [];
            if (compat in rivenBaseCompats) {
                types = rivenBaseCompats[compat].map(x => "/Lotus/Upgrades/Mods/Randomized/" + x);
            } else {
                for (const weapon of getRivenWeaponChain(this.itemMap, compat)) {
                    types = Object.values(this.itemMap)
                        .filter(x => x.riven?.compatibleItems.includes(weapon))
                        .map(x => x.uniqueName);
                    if (types.length != 0) break;
                }
            }
            if (types.length != 0 && !types.includes(this.rivenType)) {
                this.rivenType = types[0];
                toast(loc("rivenEditor_fixedType").split("|TYPE|").join(this.itemMap[types[0]].name), "warning");
            }
        }
    }

    initInputs() {
        const onChange = (id, handler) => {
            document.getElementById(id).onchange = e => {
                const value = e.target.type == "number" ? e.target.valueAsNumber : e.target.value;
                if (Number.isNaN(value)) return;
                handler(value, e.target);
                this.refresh();
            };
        };
        const toInt = (value, min, max = Infinity) => Math.min(max, Math.max(min, Math.trunc(value)));

        onChange("rivenEditor-type", value => this.setType(value));
        onChange("rivenEditor-veiled", (_, target) => (this.veiled = target.checked));

        // Unveiled
        onChange("rivenEditor-compat", value => (this.fp.compat = value));
        onChange("rivenEditor-pol", value => (this.fp.pol = value));
        onChange("rivenEditor-lvl", value => (this.fp.lvl = toInt(value, 0, 8)));
        onChange("rivenEditor-lvlReq", value => (this.fp.lvlReq = toInt(value, 0)));
        onChange("rivenEditor-rerolls", value => (this.fp.rerolls = toInt(value, 0)));

        // Veiled
        onChange("rivenEditor-challenge", value => (this.challenge = this.newChallenge(value)));
        onChange("rivenEditor-complication", value => {
            if (value) {
                this.challenge.Complication = value;
            } else {
                delete this.challenge.Complication;
            }
        });
        onChange("rivenEditor-required", value => {
            this.challenge.Required = toInt(value, 1);
            this.challenge.Progress = Math.min(this.challenge.Progress, this.challenge.Required);
        });
        onChange("rivenEditor-progress", value => {
            this.challenge.Progress = toInt(value, 0, this.challenge.Required);
        });
        onChange("rivenEditor-isSentinel", (_, target) => (this.isSentinel = target.checked));
    }

    randomFingerprint() {
        const random = list => list[Math.floor(Math.random() * list.length)];
        const weapons = this.getWeapons().filter(x => this.itemMap[x].type != "SentinelWeapons");
        const fp = {
            compat: random(weapons.length ? weapons : this.getWeapons()),
            lim: 0,
            lvl: 8,
            lvlReq: 8 + Math.floor(Math.random() * 9),
            rerolls: 0,
            pol: random(["AP_ATTACK", "AP_DEFENSE", "AP_TACTIC"]),
            buffs: [],
            curses: []
        };
        const numBuffs = 2 + Math.floor(Math.random() * 2);
        const numCurses = Math.random() < 0.5 ? 1 : 0;
        const isUnused = stat => ![...fp.buffs, ...fp.curses].some(x => x.Tag == stat.tag);
        for (const [list, count, isCurse] of [
            [fp.buffs, numBuffs, false],
            [fp.curses, numCurses, true]
        ]) {
            while (list.length < count) {
                const candidates = this.getData().stats.filter(
                    x => (isCurse ? x.canBeCurse : x.canBeBuff) && !x.isAdvancedTrait && isUnused(x)
                );
                const stat = random(candidates);
                if (!stat) break;
                list.push({ Tag: stat.tag, Value: Math.floor(Math.random() * (RIVEN_INT_MAX + 1)) });
            }
        }
        return fp;
    }

    isOpen() {
        return (
            this.el("submit").onclick === this.onSubmit &&
            single.getCurrentPath().startsWith("/webui/details") &&
            !document.getElementById("rivenEdit-card").classList.contains("d-none")
        );
    }

    getData() {
        return this.itemMap[this.rivenType].riven;
    }

    getWeapons() {
        return this.getData().compatibleItems.filter(x => this.itemMap[x]);
    }

    getWeapon() {
        const weapons = this.getWeapons();
        return getRivenWeaponChain(this.itemMap, this.fp.compat).some(x => weapons.includes(x))
            ? this.itemMap[this.fp.compat]
            : undefined;
    }

    getBaseCompats() {
        const typeName = this.rivenType.split("/").pop();
        return Object.keys(rivenBaseCompats).filter(x => rivenBaseCompats[x].includes(typeName));
    }

    canBeSentinel() {
        return this.getWeapons().some(x => this.itemMap[x].type == "SentinelWeapons");
    }

    getChallenge() {
        return this.getData().challenges.find(x => x.type == this.challenge?.Type);
    }

    newChallenge(type = this.getData().challenges[0]?.type) {
        return type && { Type: type, Progress: 0, Required: this.itemMap[type].countRange[0] };
    }

    canPickStat(stat, isCurse, slot) {
        if (slot && stat.tag == slot.Tag) return true;
        return isCurse ? stat.canBeCurse : stat.canBeBuff;
    }

    render() {
        const { rivenType, veiled } = this;
        this.el("type").value = rivenType;
        this.el("veiled").checked = veiled;
        this.el("unveiledFields").classList.toggle("d-none", veiled);
        this.el("stats").classList.toggle("d-none", veiled);
        this.el("veiledFields").classList.toggle("d-none", !veiled);
        if (veiled) {
            this.renderVeiled();
        } else {
            this.renderUnveiled();
        }
    }

    renderUnveiled() {
        const { itemMap, fp } = this;
        const baseWeapons = this.getBaseCompats().map(x => [x, getRivenWeaponName(itemMap, x)]);
        const weapons = this.getWeapons()
            .map(uniqueName => [uniqueName, itemMap[uniqueName].name])
            .sort((a, b) => a[1].localeCompare(b[1]));
        weapons.unshift(...baseWeapons);
        if (fp.compat && !weapons.some(([x]) => x == fp.compat)) {
            weapons.unshift([fp.compat, getRivenWeaponName(itemMap, fp.compat)]);
        }
        setSelectOptions(this.el("compat"), weapons, fp.compat);

        const weapon = this.getWeapon();
        const hasDifferentDispositions = new Set(this.getWeapons().map(x => itemMap[x].omegaAttenuation)).size > 1;
        this.el("disposition").textContent =
            weapon && hasDifferentDispositions
                ? ` (${loc("rivenEditor_disposition")}: ${weapon.omegaAttenuation})`
                : "";

        this.el("pol").value = fp.pol;
        this.el("lvl").value = fp.lvl ?? 0;
        this.el("lvlReq").value = fp.lvlReq ?? 0;
        this.el("rerolls").value = fp.rerolls ?? 0;
        this.renderStats(false);
        this.renderStats(true);
    }

    renderVeiled() {
        const { itemMap, challenge, isSentinel } = this;
        const challengeData = this.getChallenge();

        const challenges = this.getData().challenges.map(x => [x.type, itemMap[x.type].name.replace("|COUNT|", "N")]);
        setSelectOptions(this.el("challenge"), challenges, challenge?.Type);

        const complicationLabel = x => {
            const { name, countMultiplier } = itemMap[x];
            return countMultiplier != 1 ? `${name} (x${countMultiplier})` : name;
        };
        const complications = (challengeData?.complications ?? []).map(x => [x, complicationLabel(x)]);
        setSelectOptions(
            this.el("complication"),
            [["", loc("general_none")], ...complications],
            challenge?.Complication ?? ""
        );

        this.el("countRange").textContent = challengeData
            ? ` (${itemMap[challengeData.type].countRange.join("-")})`
            : "";
        this.el("required").value = challenge?.Required ?? "";
        this.el("progress").value = challenge?.Progress ?? "";
        this.el("progress").max = challenge?.Required ?? "";

        const canBeSentinel = this.canBeSentinel();
        this.el("isSentinel").disabled = !canBeSentinel;
        this.el("isSentinel").checked = canBeSentinel && isSentinel;
    }

    renderStats(isCurse) {
        const list = isCurse ? this.fp.curses : this.fp.buffs;
        const canAdd = this.getData().stats.some(x => this.canPickStat(x, isCurse, undefined));
        this.renderStatList(isCurse ? "curses" : "buffs", list, canAdd, (entry, index) =>
            this.createStatRow(list, entry, index, isCurse)
        );
    }

    createStatRow(list, entry, index, isCurse) {
        const row = document.createElement("div");
        row.className = "input-group mb-2";

        const stat = entry && this.getData().stats.find(x => x.tag == entry.Tag);
        row.appendChild(this.createStatSelect(list, entry, index, isCurse, stat));

        if (stat) {
            row.append(...this.createStatValueCells(entry, isCurse, stat));
        } else if (!entry) {
            const input = createStatCell("input", "0 0 100px", "form-control");
            input.type = "number";
            input.disabled = true;
            row.append(
                input,
                createStatCell("span", "0 0 130px", "input-group-text"),
                createStatCell("span", "0 0 50px", "input-group-text")
            );
        }
        return row;
    }

    createStatSelect(list, entry, index, isCurse, stat) {
        const placeholderWithUnit = new RegExp(rivenPlaceholder.source + "\\S*\\s*", "i");
        const statName = x => capitalize(stripRivenLabelTags(x.label).replace(placeholderWithUnit, "").trim());
        const options =
            entry && !stat
                ? [[entry.Tag, entry.Tag]]
                : this.getData()
                      .stats.filter(x => this.canPickStat(x, isCurse, entry))
                      .map(x => [x.tag, (x.isAdvancedTrait ? "◆ " : "") + statName(x)]);
        return this.createStatTypeSelect({
            list,
            entry,
            index,
            key: "Tag",
            options,
            newEntry: Tag => ({ Tag, Value: rivenFloatToRoll(0.5) })
        });
    }

    createStatValueCells(entry, isCurse, stat) {
        const omegaAttenuation = this.getWeapon()?.omegaAttenuation ?? 1;
        const valueAt = roll => getRivenStatValue(stat, isCurse, roll, this.fp, omegaAttenuation);
        const display0 = rivenStatToDisplay(stat, valueAt(0));
        const display1 = rivenStatToDisplay(stat, valueAt(1));
        const min = Math.min(display0, display1);
        const max = Math.max(display0, display1);
        const roll = rivenRollToFloat(entry.Value);

        const input = createStatCell("input", "0 0 100px", "form-control");
        input.type = "number";
        input.step = "any";
        input.min = min;
        input.max = max;
        input.value = rivenStatToDisplay(stat, valueAt(roll));
        input.onchange = () => {
            if (Number.isNaN(input.valueAsNumber)) return;
            const d0 = rivenStatToDisplay(stat, 0);
            const d1 = rivenStatToDisplay(stat, 1);
            const value = (input.valueAsNumber - d0) / (d1 - d0);
            entry.Value = rivenFloatToRoll((value - valueAt(0)) / (valueAt(1) - valueAt(0)));
            this.refresh();
        };

        const range = createStatCell("span", "0 0 130px");
        range.textContent = min + " ... " + max;

        const grade = createStatCell("span", "0 0 50px");
        const gradeValue = (isCurse ? 1 - roll : roll) * 20 - 10;
        grade.textContent = rivenGrades.find(([min]) => gradeValue >= min)?.[1] ?? "F";

        return [input, range, grade];
    }

    getPreviewLines() {
        return this.veiled ? this.getVeiledPreviewLines() : this.getUnveiledPreviewLines();
    }

    getVeiledPreviewLines() {
        const { itemMap, challenge } = this;
        const challengeData = this.getChallenge();
        if (!challengeData) return [];

        let text = itemMap[challengeData.type].name.replace("|COUNT|", challenge.Required);
        if (challengeData.complications.includes(challenge.Complication)) {
            const complication = itemMap[challenge.Complication].name;
            const separator = /^[,，、]/.test(complication) ? "" : " ";
            text = text.replace(/[.。]?\s*$/, "") + separator + complication;
        }
        return [itemMap[this.rivenType].name, `${text} (${challenge.Progress}/${challenge.Required})`];
    }

    getUnveiledPreviewLines() {
        const { fp } = this;
        const stats = this.getData().stats;
        const omegaAttenuation = this.getWeapon()?.omegaAttenuation ?? 1;
        const lines = [(getRivenWeaponName(this.itemMap, fp.compat) ?? "") + " " + getRivenName(stats, fp.buffs)];
        for (const [list, isCurse] of [
            [fp.buffs, false],
            [fp.curses, true]
        ]) {
            for (const entry of list) {
                const stat = stats.find(x => x.tag == entry.Tag);
                if (!stat) continue;
                let value = getRivenStatValue(stat, isCurse, rivenRollToFloat(entry.Value), fp, omegaAttenuation);
                if (stat.tag == "WeaponAmmoEfficiency") value = Math.max(-0.75, value);
                const display = rivenStatToDisplay(stat, value);
                const str = stat.tag.includes("FactionDamage")
                    ? "x" + display.toFixed(2)
                    : (display >= 0 ? "+" : "") + display;
                const label = stripRivenLabelTags(stat.label).trim();
                lines.push(rivenPlaceholder.test(label) ? label.replace(rivenPlaceholder, str) : str + " " + label);
            }
        }
        return lines;
    }

    setType(rivenType) {
        this.rivenType = rivenType;
        const { fp } = this;
        const riven = this.getData();
        if (!this.getWeapon() && !this.getBaseCompats().includes(fp.compat)) fp.compat = this.getWeapons()[0];
        const hasStat = x => riven.stats.some(stat => stat.tag == x.Tag);
        fp.buffs = fp.buffs.filter(hasStat);
        fp.curses = fp.curses.filter(hasStat);
        if (!this.getChallenge()) this.challenge = this.newChallenge();
    }

    setFingerprint(fingerprint) {
        this.veiled = "challenge" in fingerprint;
        this.challenge = fingerprint.challenge ?? this.newChallenge();
        this.isSentinel = !!fingerprint.IsSentinel;
        if (!("buffs" in fingerprint)) {
            this.fp ??= this.randomFingerprint();
            return false;
        }
        const stats = list => (Array.isArray(list) ? list : []).filter(x => x?.Tag);
        this.fp = { ...fingerprint, buffs: stats(fingerprint.buffs), curses: stats(fingerprint.curses) };
        return (
            this.fp.buffs.length != (fingerprint.buffs?.length ?? 0) ||
            this.fp.curses.length != (fingerprint.curses?.length ?? 0)
        );
    }

    fixFingerprint(previous) {
        const fixed = new Set();
        const fix = (key, valid, apply) => {
            if (!valid) {
                apply();
                if (key) fixed.add(key);
            }
        };
        if (this.veiled) {
            this.fixChallenge(fixed, fix);
        } else {
            this.fixUnveiled(previous, fix);
        }
        return [...fixed];
    }

    fixChallenge(fixed, fix) {
        const challengeData = this.getChallenge();
        if (!challengeData) {
            this.challenge = this.newChallenge();
            fixed.add("rivenEditor_challenge");
            return;
        }
        const c = this.challenge;
        fix("rivenEditor_required", isIntInRange(c.Required, 1, Infinity), () => {
            c.Required =
                c.Required === undefined ? this.itemMap[c.Type].countRange[0] : clampInt(c.Required, 1, Infinity);
        });
        fix("rivenEditor_progress", isIntInRange(c.Progress, 0, c.Required), () => {
            c.Progress = clampInt(c.Progress, 0, c.Required);
        });
        fix(
            "rivenEditor_complication",
            !c.Complication || challengeData.complications.includes(c.Complication),
            () => delete c.Complication
        );
    }

    fixUnveiled(previous, fix) {
        const { fp } = this;
        const restore = (field, min, max) => {
            fp[field] = fp[field] === undefined ? (previous?.[field] ?? min) : clampInt(fp[field], min, max);
        };
        fix("rivenEditor_weapon", typeof fp.compat == "string", () => {
            fp.compat = previous?.compat ?? this.getWeapons()[0];
        });
        fix("rivenEditor_polarity", rivenPolarities.includes(fp.pol), () => {
            fp.pol = rivenPolarities.includes(previous?.pol) ? previous.pol : rivenPolarities[0];
        });
        fix("code_rank", isIntInRange(fp.lvl, 0, 8), () => {
            fp.lvl = fp.lvl === undefined ? (previous?.lvl ?? 8) : clampInt(fp.lvl, 0, 8);
        });
        fix("rivenEditor_masteryReq", isIntInRange(fp.lvlReq, 0, Infinity), () => restore("lvlReq", 0, Infinity));
        fix("code_rerollsNumber", isIntInRange(fp.rerolls, 0, Infinity), () => restore("rerolls", 0, Infinity));
        fix(undefined, isIntInRange(fp.lim, 0, Infinity), () => restore("lim", 0, Infinity));
        for (const [list, key] of [
            [fp.buffs, "rivenEditor_buffs"],
            [fp.curses, "rivenEditor_curses"]
        ]) {
            for (const stat of list) {
                fix(key, isIntInRange(stat.Value, 0, RIVEN_INT_MAX), () => {
                    stat.Value = clampInt(stat.Value, 0, RIVEN_INT_MAX);
                });
            }
        }
    }

    getFingerprint() {
        const { veiled, challenge, isSentinel, fp } = this;
        if (veiled) {
            const fingerprint = { challenge: { ...challenge } };
            if (!fingerprint.challenge.Complication) delete fingerprint.challenge.Complication;
            if (isSentinel && this.canBeSentinel()) fingerprint.IsSentinel = true;
            return fingerprint;
        }
        const { compat, lim, lvl, lvlReq, rerolls, pol, buffs, curses } = fp;
        const fingerprint = { compat, lim, lvl, lvlReq, rerolls, pol, buffs, curses, ...fp };
        delete fingerprint.challenge;
        delete fingerprint.IsSentinel;
        if (this.getWeapon()?.type == "SentinelWeapons") fingerprint.IsSentinel = true;
        return fingerprint;
    }

    validate() {
        if (this.veiled) return this.challenge ? undefined : "rivenEditor_noChallenges";
        return this.fp.buffs.length == 0 ? "rivenEditor_needBuff" : undefined;
    }

    getUpgradeType() {
        return this.rivenType;
    }

    send(fingerprint) {
        if (this.item) return super.send(fingerprint);
        return $.post({
            url: "/custom/addItems?" + window.authz,
            contentType: "application/json",
            data: JSON.stringify([{ ItemType: this.rivenType, ItemCount: 1, Fingerprint: JSON.stringify(fingerprint) }])
        });
    }

    onSaved(fingerprint) {
        if (!this.item) {
            toast(loc("code_succAdded"), "success");
            this.onAdded();
            return;
        }
        super.onSaved(fingerprint);
        const { item, rivenType } = this;
        item.ItemType = rivenType;
        if (!this.isOpen()) return;

        const name = this.itemMap[rivenType].name;
        const pipeIndex = item.ItemName?.indexOf("|") ?? -1;
        if (!item.ItemName) {
            document.getElementById("detailedView-title").textContent = name;
        } else if (pipeIndex == -1) {
            document.querySelector("#detailedView-route .text-body-secondary").textContent = name;
        } else {
            document.getElementById("detailedView-title").textContent =
                item.ItemName.substr(1 + pipeIndex) + " " + name;
        }
    }

    onAdded() {
        inventory_data = undefined;
        if (!this.isOpen()) return;
        getInventoryData().then(inventory => {
            if (!this.isOpen()) return;
            const riven = inventory.Upgrades.findLast(x => x.ItemType == this.rivenType);
            single.loadRoute(
                riven ? "/webui/details?productCategory=Upgrades&itemId=" + riven.ItemId.$oid : single.getCurrentPath()
            );
        });
    }
}

function openRivenCreator() {
    const rivenType = document.getElementById("addriven-type").value;
    single.loadRoute("/webui/details?productCategory=Upgrades&rivenType=" + encodeURIComponent(rivenType));
}

const u5Rarities = ["COMMON", "UNCOMMON", "RARE"];

function getU5ModName(itemMap, itemType, fits) {
    const meta = itemMap[itemType];
    let name = meta.name;
    if (fits && meta.fits.length > 1) {
        name = loc("code_U5Mod").replace("|TYPE|", itemMap[fits]?.name ?? fits);
        name = loc("code_updateSuffix").replace("|TYPE|", name).replace("|VALUE|", "5");
    }
    return name;
}

const u5AmbiguousModules = ["/Lotus/Upgrades/Modules/GrineerMeleeModule", "/Lotus/Upgrades/Modules/TennoSwordModule"];

function getU5ModTitle(itemMap, itemType, fits) {
    const name = getU5ModName(itemMap, itemType, fits);
    return u5AmbiguousModules.includes(itemType) ? name + " [" + itemType.split("/").pop() + "]" : name;
}

class U5ModEditor extends ModEditor {
    constructor(itemMap, item) {
        super(itemMap, item, "u5ModEdit");
        this.meta = itemMap[item.ItemType];
        this.setFingerprint(JSON.parse(item.UpgradeFingerprint));

        setSelectOptions(
            this.el("fits"),
            this.meta.fits.map(fit => [fit.type, itemMap[fit.type]?.name ?? fit.type]),
            this.fp.fits
        );
        this.el("upgradesHint").innerHTML = icons.note;
        this.el("fits").disabled = this.meta.fits.length < 2;
        this.initCommon();
        this.initInputs();
        this.refresh();
    }

    initInputs() {
        this.el("fits").onchange = e => {
            this.fp.fits = e.target.value;
            this.refresh();
        };
        this.el("reqLevel").onchange = e => {
            if (Number.isNaN(e.target.valueAsNumber)) return;
            this.fp.reqLevel = clampInt(e.target.valueAsNumber, 0, 30);
            this.refresh();
        };
    }

    hasFixedUpgrade() {
        return this.meta.upgrades.length == 1;
    }

    getUpgradeMeta(type) {
        return this.meta.upgrades.find(x => x.type == type);
    }

    getStatAtten() {
        return this.meta.fits.find(x => x.type == this.fp.fits)?.statAtten || 1;
    }

    getUpgradeName(type) {
        const upgradeMeta = this.getUpgradeMeta(type);
        if (!upgradeMeta) return type;
        return upgradeMeta.name ? toTitleCase(upgradeMeta.name) : loc(upgradeMeta.locKey);
    }

    getRarityName(rarity) {
        return loc(this.itemMap["/Lotus/Language/Labels/" + rarity]?.name ?? rarity);
    }

    getDisplayRange(upgrade) {
        const upgradeMeta = this.getUpgradeMeta(upgrade.upgrade);
        if (!upgradeMeta) return undefined;
        const [min, max] = upgradeMeta.ranges[upgrade.valueRarity];
        const statAtten = this.getStatAtten();
        return {
            min: +(min * statAtten).toFixed(1),
            max: +(max * statAtten).toFixed(1),
            unit: upgradeMeta.isPercent ? "%" : this.itemMap["/Lotus/Language/UiElements/PLACEMENT_METERS"].name
        };
    }

    getDisplayValue(upgrade) {
        const range = this.getDisplayRange(upgrade);
        return range && +fromU5UpgradeFingerprintValue(upgrade.value, range.min, range.max).toFixed(1);
    }

    render() {
        this.el("fits").value = this.fp.fits;
        this.el("reqLevel").value = this.fp.reqLevel;
        const { upgrades } = this.fp;
        const canAdd = this.meta.upgrades.some(x => !upgrades.some(y => y.upgrade == x.type));
        this.renderStatList("upgrades", upgrades, canAdd, (upgrade, index) => this.createUpgradeRow(upgrade, index));
    }

    createUpgradeRow(upgrade, index) {
        const row = document.createElement("div");
        row.className = "input-group mb-2";
        row.appendChild(this.createTypeSelect(upgrade, index));

        const raritySelect = document.createElement("select");
        raritySelect.className = "form-control";
        raritySelect.style.flex = "0 0 140px";
        setSelectOptions(
            raritySelect,
            u5Rarities.map(x => [x, this.getRarityName(x)]),
            upgrade?.valueRarity ?? "COMMON"
        );
        raritySelect.disabled = !upgrade;
        raritySelect.onchange = () => {
            upgrade.valueRarity = raritySelect.value;
            this.refresh();
        };
        row.appendChild(raritySelect);

        const range = upgrade && this.getDisplayRange(upgrade);
        const input = createStatCell("input", "0 0 100px", "form-control");
        input.type = "number";
        input.step = "0.1";
        input.disabled = !range;
        if (range) {
            input.min = range.min;
            input.max = range.max;
            input.value = this.getDisplayValue(upgrade);
            input.onchange = () => {
                if (Number.isNaN(input.valueAsNumber)) return;
                const value = toU5UpgradeFingerprintValue(input.valueAsNumber, range.min, range.max);
                upgrade.value = Math.min(1, Math.max(0.0001, value));
                this.refresh();
            };
        }
        row.appendChild(input);

        const unit = createStatCell("span", "0 0 50px");
        unit.textContent = range?.unit ?? "";
        row.appendChild(unit);

        const rangeText = createStatCell("span", "0 0 130px");
        rangeText.textContent = range ? range.min + " ... " + range.max : "";
        row.appendChild(rangeText);
        return row;
    }

    createTypeSelect(upgrade, index) {
        const { upgrades } = this.fp;
        const options =
            upgrade && !this.getUpgradeMeta(upgrade.upgrade)
                ? [[upgrade.upgrade, upgrade.upgrade]]
                : this.meta.upgrades
                      .filter(x => !upgrades.some(y => y !== upgrade && y.upgrade == x.type))
                      .map(x => [x.type, this.getUpgradeName(x.type)]);
        const select = this.createStatTypeSelect({
            list: upgrades,
            entry: upgrade,
            index,
            key: "upgrade",
            options,
            newEntry: type => ({ upgrade: type, valueRarity: "COMMON", value: 1 })
        });
        select.disabled = this.hasFixedUpgrade();
        return select;
    }

    getFingerprint() {
        return this.fp;
    }

    importFingerprint(fingerprint) {
        this.setFingerprint(fingerprint);
    }

    getPreviewLines() {
        const lines = [getU5ModName(this.itemMap, this.item.ItemType, this.fp.fits)];
        for (const upgrade of this.fp.upgrades) {
            const range = this.getDisplayRange(upgrade);
            if (!range) continue;
            const value = this.getDisplayValue(upgrade);
            lines.push(
                `${value >= 0 ? "+" : ""}${value}${range.unit == "%" ? "%" : " " + range.unit} ${this.getUpgradeName(upgrade.upgrade)}`
            );
        }

        return lines;
    }

    setFingerprint(fingerprint) {
        const fits = this.meta.fits.map(x => x.type);
        const upgrades = (Array.isArray(fingerprint.upgrades) ? fingerprint.upgrades : [])
            .filter(x => typeof x?.upgrade == "string" && x.upgrade)
            .filter((x, i, list) => list.findIndex(y => y.upgrade == x.upgrade) == i)
            .map(x => ({
                ...x,
                valueRarity: u5Rarities.includes(x.valueRarity) ? x.valueRarity : "COMMON",
                value: Math.min(1, Math.max(0.0001, Number(x.value) || 0))
            }));
        if (this.hasFixedUpgrade() && upgrades.length == 0) {
            upgrades.push({ upgrade: this.meta.upgrades[0].type, valueRarity: "COMMON", value: 1 });
        }
        this.fp = {
            ...fingerprint,
            reqLevel: clampInt(fingerprint.reqLevel, 0, 30),
            fits: fits.includes(fingerprint.fits) ? fingerprint.fits : fits[0],
            upgrades
        };
    }

    validate() {
        return this.fp.upgrades.length == 0 ? "detailedView_u5ModEditNeedUpgrade" : undefined;
    }
}
