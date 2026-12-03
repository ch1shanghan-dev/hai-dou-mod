/* 无名海斗 · 内联的池子系技能（自动生成，勿手改）
 * ★ 必须从 noname 导入 lib/game/get/ui/ai/_status：搬过来的技能函数里大量裸引用这些变量，
 *   少了 import 就是 "lib is not defined"，进游戏一点技能就崩。
 *
 * 来源：extension/池子魔将/skills/index.js、extension/池子潘璋/skills/index.js
 * 目的：玩家没装这两个扩展时，0.1.1 里对应海克斯也能完整生效。
 * 生成脚本：dev/_gen-pool-ext.cjs（改动请改脚本后重跑）
 *
 * 共 31 个技能：csh_wanglie、csh_liegong、csh_zhangxingcai_qiangwu、csh_huanxiang、csh_jinghua、csh_xionghuo、csh_juguan、csh_wuwei、csh_ssx_pianzhu、csh_xiantu、csh_yangzhi、csh_jiagiang、csh_chuanfa、csh_xingyou、csh_yumiao、csh_liangwang、csh_chaogong、csh_daxiao、csh_renjin、csh_xiansha、cshex_yaoji、cshex_juedao、csh_wanshi、csh_lieqiong、csh_huangyuan、csh_yetian、csh_xiantu_mod、csh_jiagiang_sha、csh_yinkui、csh_qianniao、csh_zhouyin
 */

import { lib, game, ui, get, ai, _status } from "../../../noname.js";

const SKILLS = {
    "csh_wanglie": {
                trigger: {
                    player: "useCardToPlayered",
                },
                filter: function (event, player) {
                    return event.card.name == "sha" && event.target.countCards("hej") > 0;
                },
                check: function (event, player) {
                    return get.attitude(player, event.target) < 0;
                },
                logTarget: "target",
                content: function () {
                    "step 0";
                    trigger.target.showHandcards();
                    "step 1";
                    var cards = trigger.target.getCards("hej");
                    var list = [];
                    for (var i = 0; i < cards.length; i++) {
                        list.add(get.color(cards[i]));
                    }
                    if (list.length == 1) event._result = { control: list[0] };
                    else {
                        list.sort();
                        trigger.target
                            .chooseControl(list)
                            .set("prompt", "选择弃置一种颜色的所有牌")
                            .set("ai", function () {
                                var player = _status.event.player;
                                if (
                                    get.value(player.getCards("hej", { color: "red" })) >=
                                    get.value(player.getCards("hej", { color: "black" }))
                                )
                                    return "black";
                                return "red";
                            });
                    }
                    "step 2";
                    trigger.target.discard(trigger.target.getCards("hej", { color: result.control }));
                    player.draw(trigger.target.getCards("hej", { color: result.control }).length);
                },
                "skill_id": "csh_wanglie",
                "_priority": 0,
            },
    "csh_liegong": {
                charlotte: true,
                derivation: ["csh_wanshi", "csh_lieqiong"],
                init(player) {
                    if (typeof player.storage.csh_liegong_xian != "number") {
                        player.storage.csh_liegong_xian = 0;
                        if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_liegong_xian");
                        player.markSkill("csh_liegong_xian");
                    }
                },
                trigger: { player: "useCardToPlayered" },
                filter(event, player) {
                    if (event.card.name != "sha") return false;
                    if (event.targets.length != 1) return false;
                    if (!player.isPhaseUsing()) return false;
                    return (player.storage.csh_liegong_xian || 0) >= 1;
                },
                group: "csh_liegong_gain",
                async cost(event, trigger, player) {
                    const num = player.storage.csh_liegong_xian || 0;
                    const target = trigger.target;
                    event.result = await player
                        .chooseBool(get.prompt("csh_liegong"), "是否释放全部 " + num + " 点弦？")
                        .set("ai", function () {
                            const evt = get.event();
                            const player = evt.player, target = evt.target, num = evt.num;
                            if (get.attitude(player, target) > 0) return false;
                            let dmg = 1;
                            if (num >= 45) dmg++;
                            if (num >= 75) dmg++;
                            if (num >= 95) dmg++;
                            if (target.hp <= dmg && (num >= 15 || !target.hasShan())) return true;
                            if (num >= 65) return true;
                            if (!player.storage.csh_liegong_m100 && num >= 45) return false;
                            if (!player.storage.csh_liegong_m50 && num < 50) return false;
                            if (num >= 75 && get.attitude(player, target) < -1) return true;
                            if (num >= 55 && target.hp <= 2) return true;
                            return false;
                        })
                        .set("num", num)
                        .set("target", target)
                        .forResult();
                },
                async content(event, trigger, player) {
                    const num = player.storage.csh_liegong_xian || 0;
                    player.storage.csh_liegong_xian = 0;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_liegong_xian");
                    const evt = trigger.getParent();
                    const target = trigger.target;
                    game.log(player, "释放了", "#y" + num + "点弦");
                    // 发动动画：effect/csh_mmhz_liegong_banner.mp4（文鸯却敌同管线）
                    // 放在所有弦数效果结算**之前** —— 先放完横幅再逐条生效，
                    // 避免「伤害都打完了横幅才出来」。本 content 是 async，可直接 await。
                    try {
                        game.broadcastAll(function () {
                            try {
                                if (lib.cshShoushaFx) lib.cshShoushaFx.play("liegong", null);
                            } catch (eFx0) {}
                        });
                    } catch (eFx1) {}
                    var waitMs = 3060;
                    try {
                        if (lib.cshShoushaFx && typeof lib.cshShoushaFx.durOf === "function") {
                            waitMs = lib.cshShoushaFx.durOf("liegong");
    }
                    } catch (eFx2) {}
                    try {
                        game.pause();
                        await new Promise(function (resolve) {
                            setTimeout(function () {
                                try { game.resume(); } catch (eRs) {}
                                resolve();
                            }, waitMs);
                        });
                    } catch (eFx3) {}
                    const gainByType = async (type) => {
                        const card = get.cardPile((card) => get.type(card) == type);
                        if (card) await player.gain(card, "gain2");
                    };
                    if (num >= 1) {
                        await gainByType("basic");
                    }
                    if (num >= 5) {
                        await gainByType("equip");
                    }
                    if (num >= 15) {
                        if (!evt.directHit) evt.directHit = new Set();
                        evt.directHit.add(target);
                    }
                    if (num >= 25) {
                        await gainByType("trick");
                    }
                    if (num >= 35) {
                        await player.changeHujia(1);
                    }
                    if (num >= 45) {
                        if (typeof evt.baseDamage != "number") evt.baseDamage = 1;
                        evt.baseDamage++;
                    }
                    if (num >= 55) {
                        await target.chooseToDiscard(2, true);
                    }
                    if (num >= 65) {
                        player.addTempSkill("csh_liegong_extrashot", { player: "phaseEnd" });
                    }
                    if (num >= 75) {
                        if (typeof evt.baseDamage != "number") evt.baseDamage = 1;
                        evt.baseDamage++;
                    }
                    if (num >= 85) {
                        // 85弦：封印目标全部技能（含锁定技）直到其下个回合结束；baiban引擎机制，持恒/临时/装备技免疫
                        target.addTempSkill("csh_liegong_fengyin", { player: "phaseEnd" });
                    }
                    if (num >= 95) {
                        if (typeof evt.baseDamage != "number") evt.baseDamage = 1;
                        evt.baseDamage++;
                    }
                },
                ai: {
                    threaten: 1.6,
                },
                subSkill: {
                    gain: {
                        trigger: {
                            player: "useCard",
                            target: "useCardToTargeted",
                        },
                        forced: true,
                        popup: false,
                        silent: true,
                        filter(event, player, name) {
                            if (name != "useCard" && player == event.player) return false;
                            const num = get.number(event.card);
                            if (typeof num != "number" || num <= 0) return false;
                            return (player.storage.csh_liegong_xian || 0) < 100;
                        },
                        async content(event, trigger, player) {
                            const num = get.number(trigger.card);
                            const cur = player.storage.csh_liegong_xian || 0;
                            const next = Math.min(100, cur + num);
                            if (next <= cur) return;
                            player.storage.csh_liegong_xian = next;
                            if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_liegong_xian");
                            player.markSkill("csh_liegong_xian");
                            game.broadcastAll(function () {
                                if (lib.config.background_speak) game.playAudio("skill", "spshidi" + Math.ceil(Math.random() * 2));
                            });
                            if (!player.storage.csh_liegong_m50 && next >= 50) {
                                player.storage.csh_liegong_m50 = true;
                                if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_liegong_m50");
                                game.broadcastAll(function () {
                                    if (lib.config.background_speak) game.playAudio("skill", "dczhanjue1");
                                });
                                await player.addSkills(["csh_wanshi"]);
                                game.log(player, "首次持有五十点弦，获得了技能", "#y【万石】");
                            }
                            if (!player.storage.csh_liegong_m100 && next >= 100) {
                                player.storage.csh_liegong_m100 = true;
                                if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_liegong_m100");
                                game.broadcastAll(function () {
                                    if (lib.config.background_speak) game.playAudio("skill", "dczhanjue2");
                                });
                                await player.addSkills(["csh_lieqiong"]);
                                game.log(player, "首次持有一百点弦，获得了技能", "#y【裂穹】");
                            }
                        },
                    },
                    xian: {
                        marktext: "蓄弦",
                        intro: {
                            name: "弦",
                            content(storage, player) {
                                const num = player.storage.csh_liegong_xian || 0;
                                let str = "当前弦值：<b>" + num + "</b> / 100<br>使用【杀】时依弦数触发：";
                                const tiers = [
                                    [1, "摸一张基本牌"],
                                    [5, "摸一张装备牌"],
                                    [15, "此【杀】不可被响应"],
                                    [25, "摸一张锦囊牌"],
                                    [35, "获得1点护甲"],
                                    [45, "此【杀】伤害+1"],
                                    [55, "弃置其两张牌"],
                                    [65, "本回合可额外出一次【杀】"],
                                    [75, "此【杀】伤害+1"],
                                    [85, "封印其全部技能直到其下个回合结束"],
                                    [95, "此【杀】伤害+1"],
                                ];
                                for (const tier of tiers) {
                                    const on = num >= tier[0];
                                    const color = on ? "#41e07e" : "#9a9a9a";
                                    str += "<br><span style='color:" + color + "'>【" + tier[0] + "弦】</span>";
                                    str += "<br><span style='color:" + color + "'>" + tier[1] + (on ? " ✓" : "") + "</span>";
                                }
                                str += "<br>────────────";
                                const m50 = player.storage.csh_liegong_m50, m100 = player.storage.csh_liegong_m100;
                                str += "<br><span style='color:" + (m50 ? "#41e07e" : "#9a9a9a") + "'>【50弦】</span><br><span style='color:" + (m50 ? "#41e07e" : "#9a9a9a") + "'>【万石】" + (m50 ? "（已获得）" : "（还差" + Math.max(0, 50 - num) + "弦）") + "</span>";
                                str += "<br><span style='color:" + (m100 ? "#41e07e" : "#9a9a9a") + "'>【100弦】</span><br><span style='color:" + (m100 ? "#41e07e" : "#9a9a9a") + "'>【裂穹】" + (m100 ? "（已获得）" : "（还差" + Math.max(0, 100 - num) + "弦）") + "</span>";
                                return str;
                            },
                        },
                    },
                    extrashot: {
                        charlotte: true,
                        mark: true,
                        marktext: "蓄弦",
                        intro: {
                            name: "弦",
                            content: "本回合可额外出一次【杀】",
                        },
                        mod: {
                            cardUsable(card, player, num) {
                                if (card.name == "sha") return num + 1;
                            },
                        },
                    },
                    fengyin: {
                        // 官方机制：addSkillBlocker + 技能上的 skillBlocker（由 inherit baiban 提供）
                        // baiban.skillBlocker 会屏蔽绝大多数技能，持恒/装备等除外
                        charlotte: true,
                        inherit: "baiban",
                        name: "封印",
                        marktext: "封印",
                        intro: { content: "技能被封印（烈弓）" },
                        init(player, skill) {
                            player.addSkillBlocker(skill);
                            try { player.addTip(skill, "烈弓 技能失效"); } catch (e) {}
                        },
                        onremove(player, skill) {
                            player.removeSkillBlocker(skill);
                            try { player.removeTip(skill); } catch (e) {}
                        },
                    },
                },
            },
    "csh_zhangxingcai_qiangwu": {
                locked: true,
                trigger: {
                    player: "useCard1",
                    source: "damageBegin1",
                },
                forced: true,
                filter(event, player) {
                    if (event.name === "useCard") {
                        return event.card.name === "sha" && get.color(event.card) === "black";
                    }
                    if (event.name === "damage") {
                        return event.card && event.card.name === "sha" && get.color(event.card) === "red";
                    }
                    return false;
                },
                async content(event, trigger, player) {
                    if (trigger.name === "useCard") {
                        trigger.directHit.addArray(game.players);
                        game.log(player, "的黑色", "#g【杀】", "不可被响应");
                    } else if (trigger.name === "damage") {
                        trigger.num++;
                        game.log(player, "的红色", "#g【杀】", "伤害", "#y+1");
                    }
                },
                "_priority": 0,
                "skill_id": "csh_zhangxingcai_qiangwu",
            },
    "csh_huanxiang": {
                unique: true,
                charlotte: true,
                gainable: false,
                group: ["csh_huanxiang_end", "csh_huanxiang_start", "csh_huanxiang_dying", "csh_huanxiang_hurt"],
                onremove(player) {
                    player.storage.csh_huanxiang_fake = false;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_huanxiang_fake");
                    delete player.storage.csh_huanxiang_snap;
                    player.storage.csh_huanxiang_hurt = false;
                    if (player.syncStorage) {
                        player.syncStorage("csh_huanxiang_fake");
                        player.syncStorage("csh_huanxiang_snap");
                        player.syncStorage("csh_huanxiang_hurt");
                    }
                },
                subSkill: {
                    end: {
                charlotte: true,
                trigger: { player: "phaseAfter" },
                direct: true,
                filter(event, player) {
                    return !player.storage.csh_huanxiang_fake && player.isIn();
                },
                async content(event, trigger, player) {
                    // 询问开始即播语音（无论之后选什么都播，不泄露是否切换为假身）
                    const files = [
                        "csh_huanxiang_switch1.mp3",
                        "csh_huanxiang_switch2.mp3",
                        "csh_huanxiang_switch3.mp3",
                        "csh_huanxiang_switch4.mp3",
                    ];
                    const pick = files[Math.floor(Math.random() * files.length)];
                    game.broadcastAll((f) => game.playAudio("" + f), pick);
                    // ① 弃一张牌并摸两张牌（可选收益，公开）
                    if (player.countCards("he") > 0) {
                        const res = await player
                            .chooseToDiscard("幻像：是否弃置一张牌并摸两张牌？", "he", 1)
                            .set("ai", (card) => 8 - get.value(card))
                            .forResult();
                        if (res.bool) {
                            await player.draw(2);
                        }
                    }
                    // ② 秘密切换为假身（不logSkill、不记录目标向他人公开的任何信息）
                    if (!player.isIn()) return;
                    const goon = await player
                        .chooseBool("幻像：是否切换为假身？<br><span style='opacity:0.75;font-size:88%'>(其他角色不会知晓你的选择)</span>")
                        .set("ai", () => {
                            // 血量健康时切换（假身有挨打空间）；残血时假身一捅即破，不切
                            return get.player().hp >= 2;
                        })
                        .forResult();
                    if (goon.bool) {
                        player.storage.csh_huanxiang_snap = { hp: player.hp, hujia: player.hujia };
                        player.storage.csh_huanxiang_fake = true;
                        player.storage.csh_huanxiang_hurt = false;
                        player.syncStorage("csh_huanxiang_snap");
                        player.syncStorage("csh_huanxiang_fake");
                        player.syncStorage("csh_huanxiang_hurt");
                    }
                    },
                    },
                    start: {
                charlotte: true,
                trigger: { player: "phaseBefore" },
                forced: true,
                filter(event, player) {
                    return player.storage.csh_huanxiang_fake == true;
                },
                async content(event, trigger, player) {
                    const snap = player.storage.csh_huanxiang_snap;
                    if (snap) {
                        // 恢复真身：体力护甲跳回快照（公开跳变，等于向全场揭晓刚才是假身）
                        player.hp = snap.hp;
                        player.hujia = snap.hujia;
                        player.update();
                    }
                    game.log(player, "的幻像散去，真身显形");
                    // 先退出假身形态再结算惩罚：若快照体力为1，惩罚致濒死时按真身正常求桃/死亡，
                    // 而不会被〖幻像〗的濒死拦截误判为假身破碎
                    const unhurt = !player.storage.csh_huanxiang_hurt;
                    player.storage.csh_huanxiang_fake = false;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_huanxiang_fake");
                    delete player.storage.csh_huanxiang_snap;
                    player.storage.csh_huanxiang_hurt = false;
                    player.syncStorage("csh_huanxiang_fake");
                    player.syncStorage("csh_huanxiang_snap");
                    player.syncStorage("csh_huanxiang_hurt");
                    if (unhurt) {
                        game.log(player, "的假身未曾遇袭，为此付出代价");
                        await player.loseHp(1);
                    }
                    },
                    },
                    // 假身濒死拦截：取消濒死（不可被救），爆出真身+冰伤反制+自挂盒+失去技能
                    dying: {
                charlotte: true,
                trigger: { player: "dying" },
                forced: true,
                priority: 999,
                filter(event, player) {
                    return player.storage.csh_huanxiang_fake == true;
                },
                async content(event, trigger, player) {
                    // 先将真身体力/护甲跳回快照：濒死事件随后检测到体力>0会自然收尾，
                    // _status.dying 由引擎清理（若用 cancel() 会跳过清理，角色将卡在濒死态，之后无法死亡也无法求桃）
                    const snap = player.storage.csh_huanxiang_snap;
                    if (snap) {
                        player.hp = snap.hp;
                        player.hujia = snap.hujia;
                        player.update();
                    }
                    // 保险：标记 nodying，即使快照异常也不会进入求桃流程与死亡判定
                    trigger.nodying = true;
                    game.log(player, "的假身被击碎，真身显形！");
                    player.popup("假身破碎", "water");
                    player.storage.csh_huanxiang_fake = false;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_huanxiang_fake");
                    delete player.storage.csh_huanxiang_snap;
                    player.storage.csh_huanxiang_hurt = false;
                    player.syncStorage("csh_huanxiang_fake");
                    player.syncStorage("csh_huanxiang_snap");
                    player.syncStorage("csh_huanxiang_hurt");
                    if (trigger.source && trigger.source.isIn() && trigger.source != player) {
                        await trigger.source.damage(player, "ice");
                    }
                    // 若自己没有惊吓魔盒，给自己挂一个（幻像破碎的补偿护盾）
                    if (!player.storage.csh_zhali_box) {
                        player.storage.csh_zhali_box = player.playerid;
                        player.syncStorage("csh_zhali_box");
                        game.log(player, "的身边落下了惊吓魔盒");
                    }
                    await player.removeSkill("csh_huanxiang");
                    },
                    },
                    // 假身期间受到伤害的记录（③惩罚判定依据：扣过血就不罚）
                    hurt: {
                charlotte: true,
                trigger: { player: "damageEnd" },
                silent: true,
                forced: true,
                popup: false,
                filter(event, player) {
                    return event.num > 0 && player.storage.csh_huanxiang_fake == true;
                },
                async content(event, trigger, player) {
                    player.storage.csh_huanxiang_hurt = true;
                    player.syncStorage("csh_huanxiang_hurt");
                },
                    },
                },
            },
    "csh_jinghua": {
                trigger: {
                    global: "phaseUseBegin",
                },
                direct: true,
                filter: function(event,player){
                    return player.countCards('h')>0&&!player.storage.csh_jinghua;
                },
                mark: true,
                intro: {
                    content: function(storage,player){
                        if(player.isUnderControl(true)){
                            return '当一名敌方角色使用'+get.translation(get.color(storage))+'锦囊牌时，移去'+get.translation(storage)+'，取消锦囊的效果';
                        }
                        else{
                            return '当一名敌方角色使用与“幻术”牌颜色相同的锦囊牌时，移去“幻术”牌，取消锦囊的效果';
                        }
                    },
                    onunmark: function(storage,player){
                        if(storage){
                            storage.discard();
                            delete player.storage.csh_jinghua;
                        }
                    },
                },
                content: function(){
                    "step 0"
                    player.chooseCard(get.prompt2('csh_jinghua'),'将一张手牌背面朝上置于武将牌上，称为“幻术”').set('ai',function(card){
                        var player=_status.event.player;
                        if(!player) return 0;
                        var val=6-get.value(card);
                        if(get.color(card)=='black') val+=1.2;
                        var enemies=player.getEnemies?player.getEnemies():[];
                        var suitTrick=0;
                        for(var i=0;i<enemies.length;i++){
                            suitTrick+=enemies[i].countCards('h',function(c){
                                return get.type(c,'trick')=='trick'&&get.color(c)==get.color(card);
                            });
                        }
                        if(suitTrick>0) val+=Math.min(1.5,suitTrick*0.4);
                        var cname=get.name(card);
                        if(cname=='shan'||cname=='tao'||cname=='jiu') val-=5;
                        if(player.countCards('h')<=2) val-=2.5;
                        if(player.hp<=1) val-=1.5;
                        return val;
                    });
                    "step 1"
                    if(result.bool){
                        player.$give(result.cards,player);
                        player.logSkill('csh_jinghua');
                        player.storage.csh_jinghua=result.cards[0];
                        if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_jinghua");
                        player.lose(result.cards,ui.special);
                        player.markSkill('csh_jinghua');
                    }
                },
                group: ["csh_jinghua_cancel","csh_jinghua_clear"],
                subSkill: {
                    cancel: {
                        trigger: {
                            global: "useCard",
                        },
                        forced: true,
                        filter: function(event,player){
                            return player.storage.csh_jinghua&&
                                player.getEnemies().contains(event.player)&&
                                get.type(event.card,'trick')=='trick'&&
                                get.color(event.card)==get.color(player.storage.csh_jinghua);
                        },
                        content: function(){
                            'step 0'
                            game.delayx();
                            player.addExpose(0.1);
                            trigger.player.addExpose(0.1);
                            'step 1'
                            player.showCards(player.storage.csh_jinghua,get.translation(player)+'发动了【幻术】');
                            'step 2'
                            player.unmarkSkill('csh_jinghua');
                            trigger.cancel();
                            'step 3'
                            player.draw();
                        },
                        sub: true,
                        sourceSkill: "csh_jinghua",
                        "skill_id": "csh_jinghua_cancel",
                        "_priority": 0,
                    },
                    clear: {
                        trigger: {
                            player: "phaseBegin",
                        },
                        forced: true,
                        filter: function(event,player){
                            return player.storage.csh_jinghua;
                        },
                        content: function() {
                            player.$throw(player.storage.csh_jinghua);
                            game.log(player, '弃置了', player.storage.csh_jinghua);
                            player.unmarkSkill('csh_jinghua');
                            if (player.hujia <= 0) {
                                player.changeHujia();
                            } else {
                                player.draw(1);
                            }
                        },
                        sub: true,
                        sourceSkill: "csh_jinghua",
                        "skill_id": "csh_jinghua_clear",
                        "_priority": 0,
                    },
                },
                ai: {
                    threaten: 1.6,
                    order: 9.2,
                    result: {
                        player(player) {
                            // 无幻术时优先囤一张，避免空城
                            if (!player.storage.csh_jinghua && player.countCards("h") > 0) return 1.8;
                            if (player.storage.csh_jinghua && player.countCards("h") <= 1) return -0.5;
                            return 0.6;
                        },
                    },
                    effect: {
                        target: function(card,player,target){
                            if(get.type(card,'trick')=='trick'&&target.storage.csh_jinghua&&
                                get.color(card)==get.color(target.storage.csh_jinghua)){
                                return [0,0,0,0.7];
                            }
                        },
                        player: function(card, player) {
                            // 有幻术时少乱出同色关键牌；无幻术时尽量留牌发动镜花
                            if (!player.storage || !player.storage.csh_jinghua) {
                                if (player.countCards("h") <= 2 && get.type(card) !== "equip") {
                                    return [1, -0.15];
                                }
                            }
                        },
                    },
                },
                "skill_id": "csh_jinghua",
                "_priority": 0,
            },
    "csh_xionghuo": {
                enable: "phaseUse",
                filter(event, player) {
                    return player.countMark("csh_xionghuo") > 0;
                },
                filterTarget(card, player, target) {
                    return player != target && !target.hasMark("csh_xionghuo");
                },
                content() {
                    player.removeMark("csh_xionghuo", 1);
                    target.addMark("csh_xionghuo", 1);
                },
                ai: {
                    // 暴戾在自己身上是 debuff：出牌阶段第一优先级甩给敌人（仅无敌人可挂时才可能留下）
                    order() {
                        const player = _status.event.player;
                        if (player && player.countMark("csh_xionghuo") > 0) {
                            if (game.hasPlayer(c => c !== player && c.isIn() && get.attitude(player, c) < 0 && !c.hasMark("csh_xionghuo"))) {
                                return 22; // 高于几乎所有出牌阶段技能/用牌
                            }
                            return 1;
                        }
                        return 1;
                    },
                    result: {
                        target(player, target) {
                            const att = get.attitude(player, target);
                            if (att >= 0) return -20;
                            // 基础：残血优先（+1伤与阶段惩罚都更致命）
                            let score = 5.5 / Math.max(0.4, target.hp);
                            // 少牌：随机项“抽两张”收益高
                            const nhe = target.countCards("he");
                            if (nhe <= 2) score += 2.2;
                            else if (nhe <= 4) score += 1.0;
                            else if (nhe >= 7) score -= 0.4;
                            // 卖血将：+1 伤会喂技能，应回避/降权（原逻辑加分是反的）
                            const skills = target.getSkills(null, false, false) || [];
                            let maixie = 0;
                            for (const skill of skills) {
                                const info = get.info(skill);
                                if (info && info.ai && (info.ai.maixie || info.ai.maixie_hp || info.ai.maixie_defend)) {
                                    maixie += 1;
                                }
                            }
                            if (maixie > 0) score -= Math.min(3.5, 1.8 * maixie);
                            // 座次：优先下一个要行动的敌人，尽快触发阶段随机惩罚
                            try {
                                const seatPlayers = game.filterPlayer(p => p.isIn()).sortBySeat(player);
                                const idx = seatPlayers.indexOf(target);
                                if (idx === 1) score += 2.4;
                                else if (idx === 2) score += 1.2;
                                else if (idx > 0 && idx <= 4) score += 0.4;
                            } catch (e) {}
                            // 距离近、威胁高：更好集火吃到 +1 伤
                            if (get.distance(player, target) <= 1) score += 0.9;
                            score += Math.min(1.6, (get.threaten(target) || 1) * 0.4);
                            // 厚皮坦克：+1 伤价值低
                            if (target.hp >= 5) score -= 1.0;
                            if (target.hujia > 0) score -= 0.5;
                            return score;
                        },
                        player(player, target) {
                            const marks = player.countMark("csh_xionghuo") || 0;
                            if (marks <= 0) return 0;
                            const hasEnemy = game.hasPlayer(
                                c => c !== player && c.isIn() && get.attitude(player, c) < 0 && !c.hasMark("csh_xionghuo")
                            );
                            // 有敌人可挂：极高优先级，避免标记留在自己身上浪费输出
                            if (!hasEnemy) return 0;
                            if (target && get.attitude(player, target) < 0) return 12 + marks * 2;
                            return 8 + marks;
                        },
                    },
                    effect: {
                        player(card, player, target) {
                            // 对已挂暴戾的目标用伤害牌：+1 伤，提高使用意愿
                            if (
                                player !== target &&
                                target &&
                                get.tag(card, "damage") &&
                                target.hasMark("csh_xionghuo") &&
                                !target.hasSkillTag("filterDamage", null, { player: player, card: card })
                            ) {
                                return [1, 0.9];
                            }
                        },
                    },
                    threaten: 1.7,
                },
                marktext: "👿",
                intro: {
                    name: "暴戾",
                    content: "mark",
                },
                group: ["csh_xionghuo_init","csh_xionghuo_damage","csh_xionghuo_effect"],
                subSkill: {
                    init: {
                        trigger: {
                            player: "phaseBegin",
                        },
                        filter(event, player) {
                            if (player.countMark("csh_xionghuo") >= 1) {
                                return false;
                            }
                            return true;
                        },
                        frequent: true,
                        locked: false,
                        content() {
                            player.addMark("csh_xionghuo", 1);
                        },
                        "skill_id": "csh_xionghuo_init",
                        sub: true,
                        sourceSkill: "csh_xionghuo",
                        "_priority": 0,
                    },
                    damage: {
                        trigger: {
                            global: "damageBegin1",
                        },
                        filter(event, player) {
                            // 只要受伤者有标记就增伤，无论伤害来源是谁（包括自己）
                            return event.player.countMark("csh_xionghuo") > 0;
                        },
                        forced: true,
                        locked: false,
                        logTarget: "player",
                        content() {
                            trigger.num++;
                        },
                        "skill_id": "csh_xionghuo_damage",
                        sub: true,
                        sourceSkill: "csh_xionghuo",
                        "_priority": 0,
                    },
                    effect: {
                        trigger: {
                            global: "phaseUseBegin",
                        },
                        filter(event, player) {
                            return event.player.countMark("csh_xionghuo") > 0 && event.player != player;
                        },
                        line: false,
                        forced: true,
                        locked: false,
                        logTarget: "player",
                        content() {
                            "step 0";
                            trigger.player.removeMark("csh_xionghuo", trigger.player.countMark("csh_xionghuo"));
                            "step 1";
                            var num = get.rand(0, 2);
                            switch (num) {
                                case 0: {
                                    player.line(trigger.player, "fire");
                                    player.line(trigger.player, "thunder");
                                    trigger.player.recover(1);
                                    trigger.player.damage("fire", 1);
                                    trigger.player.damage("thunder", 1);
                                    trigger.player.addTempSkill("csh_xionghuo_disable");
                                    trigger.player.markAuto("csh_xionghuo_disable", [player]);
                                    break;
                                }
                                case 1: {
                                    player.line(trigger.player, "water");
                                    trigger.player.loseHp();
                                    trigger.player.addMark("csh_xionghuo_low", 1, false);
                                    trigger.player.addTempSkill("csh_xionghuo_low");
                                    break;
                                }
                                case 2: {
                                    player.line(trigger.player, "green");
                                    const cards = trigger.player.getGainableCards(player, "hej");
                                    if (cards.length) {
                                        player.gain(cards.randomGets(2), trigger.player, "giveAuto", "bySelf");
                                    }
                                    break;
                                }
                            }
                            "step 2";
                            game.delay();
                        },
                        "skill_id": "csh_xionghuo_effect",
                        sub: true,
                        sourceSkill: "csh_xionghuo",
                        "_priority": 0,
                    },
                    disable: {
                        mod: {
                            playerEnabled(card, player, target) {
                                if (card.name == "sha" && player.getStorage("csh_xionghuo_disable").includes(target)) {
                                    return false;
                                }
                            },
                        },
                        charlotte: true,
                        onremove: true,
                        mark: true,
                        marktext: "🤐",
                        intro: {
                            content: "不能对$使用【杀】",
                        },
                        "skill_id": "csh_xionghuo_disable",
                        sub: true,
                        sourceSkill: "csh_xionghuo",
                        "_priority": 0,
                    },
                    low: {
                        mod: {
                            maxHandcard(player, num) {
                                return num - 2 * player.countMark("csh_xionghuo_low");
                            },
                        },
                        charlotte: true,
                        onremove: true,
                        mark: true,
                        marktext: "😭",
                        intro: {
                            content: "手牌上限-2",
                        },
                        "skill_id": "csh_xionghuo_low",
                        sub: true,
                        sourceSkill: "csh_xionghuo",
                        "_priority": 0,
                    },
                },
                "skill_id": "csh_xionghuo",
                "_priority": 0,
            },
    "csh_juguan": {
                enable: "phaseUse",
                usable: 1,
                filter: function (event, player) {
                    return (
                        event.filterCard(
                            {
                                name: "sha",
                            },
                            player,
                            event
                        ) ||
                        event.filterCard(
                            {
                                name: "juedou",
                            },
                            player,
                            event
                        )
                    );
                },
                chooseButton: {
                    dialog: function () {
                        return ui.create.dialog("谮构", [["sha", "juedou"], "vcard"]);
                    },
                    filter: function (button, player) {
                        var evt = _status.event.getParent();
                        return evt.filterCard(
                            {
                                name: button.link[2],
                            },
                            player,
                            evt
                        );
                    },
                    check: function (button) {
                        return (
                            _status.event.player.getUseValue({
                                name: button.link[2],
                            }) * (button.link[2] == "juedou" ? 3 : 1)
                        );
                    },
                    backup: function (links) {
                        return {
                            viewAs: { name: links[0][2] },
                            filterCard: true,
                            check: function (card) {
                                return 6 - get.value(card);
                            },
                            position: "hs",
                            onuse: function (result, player) {
                                player.addTempSkill("csh_juguan_effect");
                            },
                        };
                    },
                    prompt: function (links) {
                        return "将一张手牌当" + get.translation(links[0][2]) + "使用";
                    },
                },
                ai: {
                    order: function (item, player) {
                        return Math.max(get.order({ name: "sha" }), get.order({ name: "juedou" })) + 0.35;
                    },
                    result: {
                        player(player) {
                            // 敌可杀/决斗，或对队友发动（后续摸牌收益稳定）都积极
                            if (game.hasPlayer(t => t !== player && player.canUse({ name: "sha" }, t))) return 1.3;
                            if (game.hasPlayer(t => t !== player && player.canUse({ name: "juedou" }, t))) return 1.2;
                            return 0.8;
                        },
                        target(player, target) {
                            const att = get.attitude(player, target);
                            // 对敌人：正常进攻；对队友：因技能后续摸牌收益稳定，仍给正分鼓励点
                            if (att < 0) return 1.3;
                            if (att > 0) return 0.85;
                            return 0.4;
                        },
                    },
                    effect: {
                        player(card, player, target) {
                            if (!target) return;
                            if (get.name(card) !== "sha" && get.name(card) !== "juedou") return;
                            const att = get.attitude(player, target);
                            if (att < 0) return [1, 0.3];
                            if (att > 0) return [1, 0.2];
                        },
                    },
                },
                subSkill: {
                    effect: {
                        trigger: {
                            global: "damage",
                        },
                        forced: true,
                        charlotte: true,
                        firstDo: true,
                        silent: true,
                        popup: false,
                        filter: function (event, player) {
                            var evt = event.getParent("useCard");
                            return event.card && evt && event.card == evt.card && evt.skill == "csh_juguan_backup" && evt.player == player;
                        },
                        content: function () {
                            player.addSkill("csh_juguan_draw");
                            player.markAuto("csh_juguan_draw", [trigger.player]);
                        },
                        sub: true,
                        sourceSkill: "csh_juguan",
                        "_priority": 1,
                        "skill_id": "csh_juguan_effect",
                    },
                    draw: {
                        trigger: {
                            player: "phaseDrawBegin",
                        },
                        forced: true,
                        charlotte: true,
                        onremove: true,
                        content: function () {
                            player.removeSkill("csh_juguan_draw");
                            if (!trigger.numFixed) trigger.num += 8;
                        },
                        group: "csh_juguan_clear",
                        intro: {
                            content: "若没有受到$的伤害，则下个摸牌阶段多摸八张牌",
                        },
                        sub: true,
                        sourceSkill: "csh_juguan",
                        "_priority": 0,
                        "skill_id": "csh_juguan_draw",
                    },
                    clear: {
                        trigger: {
                            player: "damage",
                        },
                        forced: true,
                        charlotte: true,
                        firstDo: true,
                        silent: true,
                        popup: false,
                        filter: function (event, player) {
                            return player.storage.csh_juguan_draw && player.storage.csh_juguan_draw.includes(event.source);
                        },
                        content: function () {
                            player.unmarkAuto("csh_juguan_draw", [trigger.source]);
                            if (!player.storage.csh_juguan_draw || !player.storage.csh_juguan_draw.length) player.removeSkill("csh_juguan_draw");
                        },
                        sub: true,
                        sourceSkill: "csh_juguan",
                        "_priority": 1,
                        "skill_id": "csh_juguan_clear",
                    },
                },
                "skill_id": "csh_juguan",
            },
    "csh_wuwei": {
                // useCardToPlayered：指定目标后（每名目标各结算一次）；旧 useCardToBegin 在部分整合包/模式不触发
                trigger: {
                    player: "useCardToPlayered",
                },
                filter: function (event, player) {
                    if (!event.target || event.target == player || !event.target.isIn()) return false;
                    // 无牌可弃则本段不发动（与描述「随机弃置一张牌」一致）
                    if (!event.target.countCards("he")) return false;
                    // 排除一些无「指定目标」意义的流程（如仅自己为使用者的特殊结算）
                    return true;
                },
                init: function (player) {
                    if (typeof player.storage.csh_wuwei != "number") player.storage.csh_wuwei = 0;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_wuwei");
                    if (!player.storage.csh_wuwei_mode) player.storage.csh_wuwei_mode = "discard";
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_wuwei_mode");
                },
                forced: true,
                logTarget: "target",
                content: function () {
                    var target = trigger.target;
                    if (target && target.isIn() && target.countCards("he")) {
                        target.randomDiscard(1, "he");
                    }
                    if (player.storage.csh_wuwei_mode != "damage") {
                        player.storage.csh_wuwei++;
                        player.markSkill("csh_wuwei");
                        player.syncStorage("csh_wuwei");
                        if (player.storage.csh_wuwei >= 2) {
                            player.storage.csh_wuwei = 0;
                            if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_wuwei");
                            player.changeHujia(1);
                        }
                    }
                },
                group: "csh_wuwei_damage",
                subSkill: {
                    damage: {
                        sub: true,
                        forced: true,
                        trigger: {
                            source: "damageEnd",
                        },
                        filter: function(event,player){
                            if(player.storage.csh_wuwei_mode!='damage') return false;
                            return event.num>0;
                        },
                        content: function(){
                            player.storage.csh_wuwei+=trigger.num;
                            player.markSkill('csh_wuwei');
                            player.syncStorage('csh_wuwei');
                            while(player.storage.csh_wuwei>=4){
                                player.storage.csh_wuwei-=4;
                                player.changeHujia(1);
                            }
                        },
                        "_priority": 100,
                        "skill_id": "csh_wuwei_damage",
                        sourceSkill: "csh_wuwei",
                    },
                },
                mark: true,
                marktext: "武威",
                intro: {
                    name: "武威",
                    markcount: function(storage,player){
                        var num=player.storage.csh_wuwei||0;
                        return player.storage.csh_wuwei_mode=='damage'?(num+"/4"):(num+"/2");
                        if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_wuwei_mode");
                    },
                    content: function(storage,player){
                        var num=player.storage.csh_wuwei||0;
                        if(player.storage.csh_wuwei_mode=='damage'){
                        if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_wuwei_mode");
                            return "已累计造成"+num+"点伤害，距离下一次获得护甲还差"+(4-num)+"点伤害。";
                        }
                        return "已以此法弃置"+num+"张牌，距离下一次获得护甲还需弃置"+(2-num)+"张牌。";
                    },
                },
                priority: 11,
                "_priority": 1100,
                "skill_id": "csh_wuwei",
            },
    "csh_ssx_pianzhu": {
                enable: "phaseUse",
                usable: 1,
                zhuanhuanji: true,
                mark: true,
                marktext: "☯",
                dynamicTranslate: true,
                intro: {
                    content(storage) {
                        if (storage) return "阴：弃置一张手牌，获得场上的一张装备牌";
                        return "阳：获得其他角色一张手牌，然后视为使用一张基本牌";
                    },
                },
                filter(event, player) {
                    if (player.storage.csh_ssx_pianzhu) {
                        return player.countCards("h") > 0 && game.hasPlayer(cur => cur.isIn() && cur.countCards("e") > 0);
                    }
                    return game.hasPlayer(cur => cur !== player && cur.isIn() && cur.countCards("h") > 0);
                },
                async content(event, trigger, player) {
                    const isYin = !!player.storage.csh_ssx_pianzhu;
                    if (isYin) {
                        const discRes = await player
                            .chooseCard("偏助：弃置一张手牌", "h", true)
                            .set("ai", card => 6.5 - get.value(card))
                            .forResult();
                        if (!discRes.bool || !discRes.cards || !discRes.cards.length) return;
                        await player.discard(discRes.cards);
                        const ownerRes = await player
                            .chooseTarget("偏助：获得一名角色的一张装备牌", true, (card, p, t) => t.isIn() && t.countCards("e") > 0)
                            .set("ai", target => {
                                const player = _status.event.player;
                                let best = 0;
                                target.getCards("e").forEach(c => {
                                    const v = get.value(c, player);
                                    if (v > best) best = v;
                                });
                                const att = get.attitude(player, target);
                                if (att > 0) return best * 0.3;
                                return best;
                            })
                            .forResult();
                        if (!ownerRes.bool || !ownerRes.targets || !ownerRes.targets.length) {
                            player.changeZhuanhuanji("csh_ssx_pianzhu");
                            return;
                        }
                        const owner = ownerRes.targets[0];
                        if (owner.countCards("e")) {
                            const equipRes = await player
                                .choosePlayerCard(owner, "e", true, "偏助：获得一张装备牌")
                                .set("ai", button => get.value(button.link, get.player()))
                                .forResult();
                            if (equipRes.bool && equipRes.cards && equipRes.cards.length) {
                                await owner.give(equipRes.cards, player, true);
                            } else if (equipRes.bool && equipRes.links && equipRes.links.length) {
                                await owner.give(equipRes.links, player, true);
                            }
                        }
                        player.changeZhuanhuanji("csh_ssx_pianzhu");
                        return;
                    }
                    // 阳
                    const targetRes = await player
                        .chooseTarget("偏助：获得一名其他角色的一张手牌", true, (card, p, t) => t !== p && t.isIn() && t.countCards("h") > 0)
                        .set("ai", target => {
                            const player = _status.event.player;
                            return -get.attitude(player, target) * (1 + target.countCards("h") / 4);
                        })
                        .forResult();
                    if (!targetRes.bool || !targetRes.targets || !targetRes.targets.length) return;
                    const target = targetRes.targets[0];
                    if (!target.isIn() || !target.countCards("h")) {
                        player.changeZhuanhuanji("csh_ssx_pianzhu");
                        return;
                    }
                    await player.gainPlayerCard(target, "h", true);
                    player.changeZhuanhuanji("csh_ssx_pianzhu");
                    // 可合法使用的基本牌（出牌阶段排除闪）
                    let vlist = [];
                    try {
                        vlist = get.inpileVCardList(info => {
                            const name = info[2];
                            if (get.type(name) !== "basic") return false;
                            if (name === "shan") return false;
                            const vc = { name: name, isCard: true };
                            if (info[3]) vc.nature = info[3];
                            try {
                                if (typeof player.hasUseTarget === "function" && player.hasUseTarget(vc, false, false)) return true;
                            } catch (e) {}
                            return game.hasPlayer(t => {
                                try {
                                    return player.canUse(vc, t, false);
                                } catch (e2) {
                                    return false;
                                }
                            });
                        }) || [];
                    } catch (e3) {
                        vlist = [];
                    }
                    if (!vlist.length) return;
                    const buttonRes = await player
                        .chooseButton(["偏助：视为使用一张基本牌", [vlist, "vcard"]], true)
                        .set("ai", button => {
                            const vc = { name: button.link[2], isCard: true };
                            if (button.link[3]) vc.nature = button.link[3];
                            try {
                                return get.player().getUseValue(vc);
                            } catch (e) {
                                return button.link[2] === "sha" ? 1.2 : button.link[2] === "tao" ? 0.8 : 0.5;
                            }
                        })
                        .forResult();
                    if (!buttonRes.bool || !buttonRes.links || !buttonRes.links.length) return;
                    const sel = buttonRes.links[0];
                    const vc = { name: sel[2], isCard: true };
                    if (sel[3]) vc.nature = sel[3];
                    await player.chooseUseTarget(vc, true, false).set("addCount", false);
                },
                ai: {
                    order(item, player) {
                        if (!player) player = _status.event.player;
                        if (player.storage && player.storage.csh_ssx_pianzhu) {
                            // 阴：有廉价杀且能拆到有价值的敌装
                            if (!player.countCards("h", "sha")) return 0;
                            if (!game.hasPlayer(c => c.countCards("e") > 0)) return 0;
                            let best = 0;
                            game.filterPlayer(c => c.countCards("e") > 0).forEach(c => {
                                const att = get.attitude(player, c);
                                c.getCards("e").forEach(card => {
                                    const v = get.value(card, player);
                                    const score = att > 0 ? v * 0.25 : v;
                                    if (score > best) best = score;
                                });
                            });
                            return best >= 5 ? 7.4 : best >= 3 ? 5.5 : 0.5;
                        }
                        // 阳：优先拆敌手牌
                        if (game.hasPlayer(c => c !== player && get.attitude(player, c) < 0 && c.countCards("h") > 0)) return 8.8;
                        if (game.hasPlayer(c => c !== player && c.countCards("h") > 0)) return 3;
                        return 0;
                    },
                    result: {
                        player(player) {
                            if (player.storage && player.storage.csh_ssx_pianzhu) {
                                if (!player.countCards("h", "sha")) return 0;
                                return game.hasPlayer(c => {
                                    if (!c.countCards("e")) return false;
                                    return get.attitude(player, c) < 0 || c === player;
                                }) ? 1 : 0;
                            }
                            return game.hasPlayer(c => c !== player && get.attitude(player, c) < 0 && c.countCards("h")) ? 1.3 : 0.15;
                        },
                    },
                    expose: 0.2,
                },
            },
    "csh_xiantu": {
                charlotte: true,
                unique: true,
                derivation: ["csh_huangyuan", "csh_yetian"],
                init(player) {
                    if (!player.storage.csh_xiantu_stage) player.storage.csh_xiantu_stage = "taixi";
                    if (typeof player.storage.csh_qi !== "number") player.storage.csh_qi = 0;
                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_qi");
                    player.markSkill("csh_xiantu");
                },
                mark: true,
                marktext: "仙途",
                intro: {
                    content(storage, player) {
                        const stageMap = { taixi: "胎息", lianqi: "练气", zhuji: "筑基", zifu: "紫府" };
                        const stage = stageMap[player.storage.csh_xiantu_stage] || "胎息";
                        const cap = ({ taixi: 6, lianqi: 10, zhuji: 20, zifu: 20 })[player.storage.csh_xiantu_stage] || 6;
                        return "境界：" + stage + "<br>炁：" + (player.storage.csh_qi || 0) + "/" + cap;
                    },
                    markcount(storage, player) {
                        return player.storage.csh_qi || 0;
                    },
                },
                // 仅显示当前境界描述
                dynamicTranslate(player) {
                    if (lib.dynamicTranslate && lib.dynamicTranslate.csh_xiantu) {
                        return lib.dynamicTranslate.csh_xiantu(player);
                    }
                    return lib.translate.csh_xiantu_info || "";
                },
                group: ["csh_xiantu_draw", "csh_xiantu_break", "csh_xiantu_damage", "csh_xiantu_mod"],
                subSkill: {
                    draw: {
                        trigger: { player: "drawAfter" },
                        forced: true,
                        filter(event, player) {
                            if (event.csh_xiantu_skip) return false;
                            if (!event.num || event.num <= 0) return false;
                            const stage = player.storage.csh_xiantu_stage || "taixi";
                            return stage === "taixi" || stage === "lianqi" || stage === "zhuji";
                        },
                        async content(event, trigger, player) {
                            const stage = player.storage.csh_xiantu_stage || "taixi";
                            // 境界对应发动语音（联机各端 playAudio）
                            try {
                                const voiceMap = { taixi: "csh_xiantu_taixi", lianqi: "csh_xiantu_lianqi", zhuji: "csh_xiantu_zhuji" };
                                if (voiceMap[stage]) game.playAudio("" + voiceMap[stage] + ".mp3");
                            } catch (eV) {}
                            const cap = ({ taixi: 6, lianqi: 10, zhuji: 20, zifu: 20 })[stage] || 6;
                            let refs = trigger.cards && trigger.cards.length ? trigger.cards.slice() : [];
                            const need = trigger.num || refs.length;
                            while (refs.length < need) refs.push(null);
                            let gainedQi = 0;
                            for (let i = 0; i < need; i++) {
                                if (!player.isIn()) break;
                                const ref = refs[i];
                                const t = ref ? get.type2(ref, false) || get.type(ref, false) : null;
                                let gained = null;
                                if (t) {
                                    gained = typeof get.cardPile2 === "function"
                                        ? get.cardPile2(c => (get.type2(c, false) || get.type(c, false)) !== t)
                                        : get.cardPile(c => (get.type2(c, false) || get.type(c, false)) !== t);
                                }
                                if (gained) {
                                    const next = player.gain(gained, "draw");
                                    if (next) {
                                        next.csh_xiantu_skip = true;
                                        next.gaintag = next.gaintag || [];
                                        next.gaintag.add("csh_xiantu_tag");
                                        await next;
                                    }
                                } else {
                                    const next = player.draw(1);
                                    if (next) {
                                        next.csh_xiantu_skip = true;
                                        next.gaintag = next.gaintag || [];
                                        next.gaintag.add("csh_xiantu_tag");
                                        await next;
                                    }
                                }
                                if ((player.storage.csh_qi || 0) < cap) {
                                    player.storage.csh_qi = (player.storage.csh_qi || 0) + 1;
                                    gainedQi++;
                                }
                            }
                            player.markSkill("csh_xiantu");
                            if (typeof player.syncStorage === "function") {
                                player.syncStorage("csh_qi");
                                player.syncStorage("csh_xiantu_stage");
                            }
                            if (gainedQi) game.log(player, "获得了", gainedQi, "点「炁」（", player.storage.csh_qi, "/", cap, "）");
                        },
                    },
                    break: {
                        trigger: { player: "phaseJieshuBegin" },
                        filter(event, player) {
                            const stage = player.storage.csh_xiantu_stage || "taixi";
                            const qi = player.storage.csh_qi || 0;
                            if (stage === "taixi") return qi >= 6;
                            if (stage === "lianqi") return qi >= 10;
                            if (stage === "zhuji") return qi >= 20;
                            return false;
                        },
                        async cost(event, trigger, player) {
                            const stage = player.storage.csh_xiantu_stage || "taixi";
                            if (stage === "taixi") {
                                const result = await player
                                    .chooseControl("赤焰（红）", "玄冥（黑）", "按兵不动")
                                    .set("prompt", "【胎息·问道】六轮将满，择色问天")
                                    .set("prompt2", "同色：六轮圆成，散尽炁意，踏入练气<br>异色：折损三炁，摸三张牌")
                                    .set("ai", () => {
                                        const player = _status.event.player;
                                        if (player.hp <= 1) return "按兵不动";
                                        return Math.random() < 0.55 ? "赤焰（红）" : "玄冥（黑）";
                                    })
                                    .forResult();
                                event.result = {
                                    bool: result.control && result.control !== "按兵不动",
                                    cost_data: result.control,
                                };
                            } else if (stage === "lianqi") {
                                const result = await player
                                    .chooseControl("凡兵（基本）", "术法（锦囊）", "法器（装备）", "按兵不动")
                                    .set("prompt", "【练气·破境】真元十重，择类破关")
                                    .set("prompt2", "同类：散尽炁意，铸就仙基，进入筑基<br>异类：折损五炁，失去1点体力并摸四张牌")
                                    .set("ai", () => {
                                        const player = _status.event.player;
                                        if (player.hp <= 1) return "按兵不动";
                                        if ((player.storage.csh_qi || 0) < 12 && player.hp <= 2) return "按兵不动";
                                        return "凡兵（基本）";
                                    })
                                    .forResult();
                                event.result = {
                                    bool: result.control && result.control !== "按兵不动",
                                    cost_data: result.control,
                                };
                            } else {
                                // 筑基 → 紫府：自选牌名，判定牌牌名相同则入紫府，否则死亡
                                const nameList = ["sha", "shan", "tao", "jiu", "wuxie", "guohe", "shunshou", "wuzhong", "nanman", "wanjian"];
                                const labels = nameList.map(n => get.translation(n));
                                labels.push("按兵不动");
                                const result = await player
                                    .chooseControl(labels)
                                    .set("prompt", "【筑基·谒天】煌元关前，择一名问天")
                                    .set("prompt2", "相同：散尽炁意，升入紫府<br>不同：身死道消")
                                    .set("ai", () => {
                                        const player = _status.event.player;
                                        if (player.hp <= 2) return "按兵不动";
                                        // 偏选牌堆常见：杀/闪
                                        return Math.random() < 0.5 ? get.translation("sha") : get.translation("shan");
                                    })
                                    .forResult();
                                if (!result.control || result.control === "按兵不动") {
                                    event.result = { bool: false };
                                    return;
                                }
                                let chosen = "sha";
                                for (const n of nameList) {
                                    if (result.control === get.translation(n) || result.control === n) {
                                        chosen = n;
                                        break;
                                    }
                                }
                                event.result = { bool: true, cost_data: chosen };
                            }
                        },
                        async content(event, trigger, player) {
                            const stage = player.storage.csh_xiantu_stage || "taixi";
                            const control = event.cost_data;
                            if (!control) return;

                            const sync = () => {
                                player.markSkill("csh_xiantu");
                                if (typeof player.syncStorage === "function") {
                                    player.syncStorage("csh_qi");
                                    player.syncStorage("csh_xiantu_stage");
                                }
                                game.broadcastAll(function (p, qi, st) {
                                    if (!p) return;
                                    p.storage.csh_qi = qi;
                                    p.storage.csh_xiantu_stage = st;
                                    if (p.markSkill) p.markSkill("csh_xiantu");
                                }, player, player.storage.csh_qi, player.storage.csh_xiantu_stage);
                            };

                            if (stage === "taixi") {
                                const color = String(control).includes("黑") ? "black" : "red";
                                const result = await player.judge(card => (get.color(card) === color ? 1 : -1)).forResult();
                                const same = result && result.card && get.color(result.card) === color;
                                if (same) {
                                    player.storage.csh_qi = 0;
                                    player.storage.csh_xiantu_stage = "lianqi";
                            if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_xiantu_stage");
                                    game.log(player, "问道有成，进入", "#g练气");
                                    player.popup("练气");
                                } else {
                                    player.storage.csh_qi = Math.max(0, (player.storage.csh_qi || 0) - 3);
                                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_qi");
                                    const next = player.draw(3);
                                    if (next) next.csh_xiantu_skip = true;
                                    await next;
                                    game.log(player, "问道未果，折损3点炁并摸三张牌");
                                }
                                sync();
                            } else if (stage === "lianqi") {
                                const typeMap = { 凡兵: "basic", 术法: "trick", 法器: "equip" };
                                let typ = "basic";
                                for (const k of Object.keys(typeMap)) {
                                    if (String(control).includes(k)) typ = typeMap[k];
                                }
                                const result = await player
                                    .judge(card => {
                                        const t = get.type2(card, false) || get.type(card, false);
                                        return t === typ ? 1 : -1;
                                    })
                                    .forResult();
                                const rt = result && result.card ? get.type2(result.card, false) || get.type(result.card, false) : null;
                                if (rt === typ) {
                                    player.storage.csh_qi = 0;
                                    player.storage.csh_xiantu_stage = "zhuji";
                            if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_xiantu_stage");
                                    await player.addSkill("csh_huangyuan");
                                    game.log(player, "破境成功，进入", "#g筑基", "，获得", "#g【煌元】");
                                    player.popup("筑基");
                                    lib.cshPlayExt("")
                                } else {
                                    player.storage.csh_qi = Math.max(0, (player.storage.csh_qi || 0) - 5);
                                    if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_qi");
                                    await player.loseHp(1);
                                    const next = player.draw(4);
                                    if (next) next.csh_xiantu_skip = true;
                                    await next;
                                    game.log(player, "破境失败，折损5点炁，失去1点体力并摸四张牌");
                                }
                                sync();
                            } else if (stage === "zhuji") {
                                const chosen = control; // 牌名
                                const result = await player
                                    .judge(card => (get.name(card) === chosen ? 2 : -2))
                                    .forResult();
                                const card = result && result.card;
                                const ok = card && get.name(card) === chosen;
                                if (ok) {
                                    player.storage.csh_qi = 0;
                                    player.storage.csh_xiantu_stage = "zifu";
                            if (typeof lib.cshSyncStorage === "function") lib.cshSyncStorage(player, "csh_xiantu_stage");
                                    game.log(player, "谒天有应，进入", "#g紫府");
                                    player.popup("紫府");
                                    lib.cshPlayExt("");
                                    if (typeof lib.cshPlaySkin === "function") {
                                        lib.cshPlaySkin(player, "csh_liximing", "csh_liximing_zifu");
                                    }
                                    if (!player.hasSkill("csh_yetian")) {
                                        player.addSkill("csh_yetian");
                                        game.log(player, "获得了", "#g【谒天】");
                                    }
                                } else {
                                    game.log(player, "谒天无果，身死道消");
                                    player.popup("道消");
                                    await player.die();
                                }
                                sync();
                            }
                        },
                    },
                    damage: {
                        trigger: { source: "damageBegin1" },
                        filter(event, player) {
                            if ((player.storage.csh_xiantu_stage || "taixi") !== "lianqi") return false;
                            if ((player.storage.csh_qi || 0) < 2) return false;
                            return event.num > 0;
                        },
                        async cost(event, trigger, player) {
                            event.result = await player
                                .chooseBool("练气·催炁：是否消耗2点炁令此伤害+1？")
                                .set("ai", () => {
                                    const player = _status.event.player;
                                    const evt = _status.event.getTrigger();
                                    if (!evt || !evt.player) return false;
                                    if (get.attitude(player, evt.player) >= 0) return false;
                                    return get.damageEffect(evt.player, player, player) > 0;
                                })
                                .forResult();
                        },
                        async content(event, trigger, player) {
                            lib.cshPlayExt("")
                            player.storage.csh_qi = Math.max(0, (player.storage.csh_qi || 0) - 2);
                            trigger.num++;
                            player.markSkill("csh_xiantu");
                            if (typeof player.syncStorage === "function") player.syncStorage("csh_qi");
                            game.log(player, "催炁伤敌，消耗2点炁，伤害+1");
                        },
                    },
                },
            },
    "csh_yangzhi": {
                enable: "phaseUse",
                usable: 1,
                filter(event, player) {
                    return game.hasPlayer((current) => current !== player && current.countCards("h") > 0);
                },
                filterTarget(card, player, target) {
                    return target !== player && target.countCards("h") > 0;
                },
                async content(event, trigger, player) {
                    const target = event.targets[0];
                    const cards = target.getCards("h");
                    const result = await player
                        .chooseButton([`羊纸：观看其手牌并选择一张牌，你将获得与其类别相同的所有牌`, cards.slice().randomSort()], true)
                        .set("ai", function (button) {
                            const evt = _status.event;
                            const p = evt.player;
                            const handcards = evt.csh_handcards;
                            const typeMap = {};
                            for (const c of handcards) {
                                const t = get.type2(c);
                                (typeMap[t] = typeMap[t] || []).push(c);
                            }
                            const enhanced = (p.storage.csh_guiyan_layer || 0) >= 8;
                            const healthy = p.hp >= 3 || p.countCards("hs", (c) => p.canSaveCard(c, p)) > 0;
                            const type = get.type2(button.link);
                            const list = typeMap[type] || [button.link];
                            const evalList = !enhanced && list.length > 5 ? list.slice(0, 5) : list;
                            let val = 0;
                            for (const c of evalList) val += get.value(c, p);
                            if (!enhanced && list.length >= 3 && !healthy) val -= 7;
                            return val;
                        })
                        .set("csh_handcards", cards)
                        .forResult();
                    if (!result.bool || !result.links?.length) {
                        return;
                    }
                    const type = get.type2(result.links[0]);
                    let got = cards.filter((c) => get.type2(c) === type);
                    const enhanced = (player.storage.csh_guiyan_layer || 0) >= 8;
                    if (!enhanced && got.length > 5) got = got.slice(0, 5);
                    if (!got.length) return;
                    player.line(target);
                    await target.give(got, player);
                    if (got.length >= 3 && !enhanced) {
                        await player.loseHp();
                    }
                },
                ai: {
                    order(item, player) {
                        // 战略优先：先偷牌再用牌（偷来的牌本回合仍可打出形成滚雪球），
                        // 必须压过顺手牵羊(7.5)/过河无懈(9)等一切常规锦囊，作为出牌阶段第一动作
                        if ((player.storage.csh_guiyan_layer || 0) >= 8) return 11;
                        return 10.5;
                    },
                    result: {
                        target(player, target) {
                            const att = get.attitude(player, target);
                            if (att > 0) return -0.8;
                            if (att < 0) return -Math.min(5, 1.5 + target.countCards("h") * 0.25);
                            return -0.4;
                        },
                        player(player, target) {
                            if (!target || !target.countCards("h")) return 0;
                            const enhanced = (player.storage.csh_guiyan_layer || 0) >= 8;
                            const att = get.attitude(player, target);
                            // 敌人在场时绝不偷友军（原逻辑仅+1.2敌向偏置，友军仍会被选中）
                            if (att > 0 && game.hasPlayer((c) => c !== player && c !== target && c.countCards("h") > 0 && get.attitude(player, c) < 0)) return -2;
                            const typeMap = {};
                            for (const c of target.getCards("h")) {
                                const t = get.type2(c);
                                (typeMap[t] = typeMap[t] || []).push(c);
                            }
                            let bestVal = 0, bestCount = 0, safeVal = 0;
                            for (const t in typeMap) {
                                const arr = typeMap[t];
                                const evalArr = !enhanced && arr.length > 5 ? arr.slice(0, 5) : arr;
                                let v = 0;
                                for (const c of evalArr) v += get.value(c, player);
                                if (v > bestVal) {
                                    bestVal = v;
                                    bestCount = arr.length;
                                }
                                if (arr.length < 3 && v > safeVal) safeVal = v;
                            }
                            let val = Math.min(bestVal, 12) * 0.6;
                            if (att < 0) {
                                val += 1.8;
                                // 战略削弱：清空敌人整类手牌的额外价值，手牌越多越值
                                val += Math.min(target.countCards("h"), 5) * 0.25;
                            }
                            if (!enhanced && bestCount >= 3) {
                                const hasSave = player.countCards("hs", (c) => player.canSaveCard(c, player)) > 0;
                                const healthy = player.hp >= 3 || hasSave;
                                if (!healthy) {
                                    if (safeVal <= 0) return -2;
                                    val = Math.min(safeVal, 6) * 0.6 + (att < 0 ? 1.8 : 0) - 0.5;
                                } else {
                                    val += 0.8;
                                }
                            }
                            const layer = player.storage.csh_guiyan_layer || 0;
                            if ((layer === 4 || layer === 9) && player.hp === 1 && bestCount >= 3 && player.countCards("hs", (c) => player.canSaveCard(c, player)) > 0) {
                                val += 4;
                            }
                            return val;
                        },
                    },
                },
            },
    "csh_jiagiang": {
                trigger: { player: "useCardToPlayered" },
                priority: 5,
                filter(event, player) {
                    if (!player.isPhaseUsing()) return false;
                    if (!event.isFirstTarget) return false;
                    if ((player.getStat("skill").csh_jiagiang || 0) >= 1) return false;
                    const card = event.card;
                    if (!card) return false;
                    if (get.name(card) !== "sha" && get.color(card) !== "black") return false;
                    return (event.targets || []).some(t => t && t.isIn() && t !== player);
                },
                check(event, player) {
                    return (event.targets || []).some(t => t !== player && get.attitude(player, t) < 0);
                },
                async content(event, trigger, player) {
                        const targets = (trigger.targets || []).filter(t => t && t.isIn() && t !== player);
                        if (!targets.length) return;
                        let victim = targets[0];
                        // 仅多目标时需要选择
                        if (targets.length > 1) {
                            const { bool, targets: chosen } = await player
                                .chooseTarget("架枪：令一名目标选择", true, (card, p, t) => targets.includes(t))
                                .set("ai", t => {
                                    const att = get.attitude(player, t);
                                    let s = -att;
                                    if (t.hp <= 2) s += 2;
                                    s += Math.min(3, t.countCards("he") * 0.35);
                                    return s;
                                })
                                .forResult();
                            if (!bool || !chosen || !chosen[0]) return;
                            victim = chosen[0];
                        }
                        // 确认有效目标后再计入本回合使用次数，避免空耗
                        player.getStat("skill").csh_jiagiang = (player.getStat("skill").csh_jiagiang || 0) + 1;
                        const type = get.type2(trigger.card);
                        const choices = ["交一张同类型牌", "弃两张不同类型牌", "不可响应，你出杀+1"];
                        const { control } = await victim
                            .chooseControl(choices)
                            .set("ai", () => {
                                // 被架枪者视角：权衡「交/弃资源」与「硬吃不可响应」
                                const att = get.attitude(victim, player);
                                const sameCards = victim.getCards("he", c => get.type2(c) === type);
                                const diffCards = victim.getCards("he", c => get.type2(c) !== type);
                                const same = sameCards.length;
                                const diff = diffCards.length;
                                const minSameVal = same ? Math.min(...sameCards.map(c => get.value(c, victim))) : 99;
                                const minDiffVal = diff >= 2
                                    ? diffCards.slice().sort((a, b) => get.value(a, victim) - get.value(b, victim)).slice(0, 2).reduce((s, c) => s + get.value(c, victim), 0)
                                    : 99;
                                // 友方：尽量交/弃，避免自己人被不可响应
                                if (att >= 0) {
                                    if (same > 0 && minSameVal <= 7) return "交一张同类型牌";
                                    if (diff >= 2 && minDiffVal <= 12) return "弃两张不同类型牌";
                                    return "不可响应，你出杀+1";
                                }
                                // 敌对：估计硬吃的伤害风险
                                const card = trigger.card;
                                const isSha = get.name(card) === "sha";
                                const shan = victim.countCards("hs", "shan");
                                const canStop = !isSha || shan > 0 || victim.hp + (victim.hujia || 0) > 2;
                                // 低价值牌可交则交；关键牌宁可不响应（若还能防住）
                                if (same > 0 && minSameVal <= 5) return "交一张同类型牌";
                                if (diff >= 2 && minDiffVal <= 9) return "弃两张不同类型牌";
                                // 杀且无闪且残血：优先交/弃保命
                                if (isSha && shan === 0 && victim.hp + (victim.hujia || 0) <= 2) {
                                    if (same > 0) return "交一张同类型牌";
                                    if (diff >= 2) return "弃两张不同类型牌";
                                }
                                // 能防住且交/弃代价高 → 硬吃
                                if (canStop && minSameVal > 6 && minDiffVal > 10) return "不可响应，你出杀+1";
                                if (same > 0) return "交一张同类型牌";
                                if (diff >= 2) return "弃两张不同类型牌";
                                return "不可响应，你出杀+1";
                            })
                            .forResult();
                        const parent = trigger.getParent && trigger.getParent();
                        const applyDirect = () => {
                            if (parent && parent.directHit) parent.directHit.add(victim);
                            player.addTempSkill("csh_jiagiang_sha", "phaseAfter");
                            player.addMark("csh_jiagiang_sha", 1);
                        };
                        if (control === "交一张同类型牌") {
                            if (victim.countCards("he", c => get.type2(c) === type) > 0) {
                                const { bool: b, cards } = await victim
                                    .chooseCard("he", true, "交给" + get.translation(player) + "一张同类型牌", c => get.type2(c) === type)
                                    .set("ai", c => 6 - get.value(c))
                                    .forResult();
                                if (b && cards && cards.length) await victim.give(cards, player, "giveAuto");
                                else applyDirect();
                            } else applyDirect();
                        } else if (control === "弃两张不同类型牌") {
                            if (victim.countCards("he", c => get.type2(c) !== type) >= 2) {
                                const { bool: b, cards } = await victim
                                    .chooseCard("he", 2, true, "弃置两张不同类型牌", c => get.type2(c) !== type)
                                    .set("ai", c => 5 - get.value(c))
                                    .forResult();
                                if (b && cards && cards.length) await victim.discard(cards);
                                else applyDirect();
                            } else applyDirect();
                        } else {
                            applyDirect();
                        }
                },
                ai: {
                    expose: 0.35,
                    threaten: 1.2,
                    effect: {
                        player(card, player, target) {
                            if (!target || target === player) return;
                            if ((player.getStat("skill").csh_jiagiang || 0) >= 1) return;
                            if (get.name(card) === "sha" || get.color(card) === "black") {
                                if (get.attitude(player, target) < 0) return [1, 0.4];
                            }
                        },
                    },
                },
            },
    "csh_chuanfa": {
                enable: "phaseUse",
                usable: 1,
                filter(event, player) {
                    return player.countCards("h", card => get.type(card) === "trick" || get.type(card) === "delay") > 0;
                },
                filterCard(card) {
                    return get.type(card) === "trick" || get.type(card) === "delay";
                },
                check(card) {
                    // 优先垫低价值锦囊
                    return 12 - get.value(card);
                },
                async content(event, trigger, player) {
                    await player.draw(4);
                },
                ai: {
                    order: 10,
                    threaten: 2,
                    result: {
                        player(player) {
                            // 有可垫锦囊就积极发动（4摸换1锦囊极赚）
                            if (player.countCards("h", c => get.type(c) === "trick" || get.type(c) === "delay")) return 2;
                            return 0;
                        },
                    },
                },
                _priority: 0,
                skill_id: "csh_chuanfa",
            },
    "csh_xingyou": {
                forced: true,
                marktext: "⭐",
                intro: {
                    name: "星",
                    content: "mark",
                },
                usable: 1,
                trigger: {
                    player: ["useCard","respond"],
                },
                filter(event, player) {
                    return Array.isArray(event.respondTo) && event.respondTo[0] != player;
                },
                content: function() {
                player.draw();
                player.addMark("csh_xingyou",1);
                },
                group: "csh_xingyou_mopai",
                "audioname2": {
                    yanghuiyu: "quanfeng",
                },
                "skill_id": "csh_xingyou",
                subSkill: {
                    mopai: {
                        trigger: {
                            global: "roundStart",
                        },
                        forced: true,
                        content: function() {
                            player.draw(2 * player.countMark("csh_xingyou"));
                            player.removeMark("csh_xingyou", player.countMark("csh_xingyou"), false);
                            game.update;
                        },
                        "audioname2": {
                            yanghuiyu: "quanfeng",
                        },
                        "skill_id": "csh_xingyou_mopai",
                        "_priority": 0,
                    },
                },
                "_priority": 0,
            },
    "csh_yumiao": {
                trigger: {
                    global: "phaseEnd",
                    player: "phaseDrawBefore",
                },
                forced: true,
                popup: false,
                mark: true,
                marktext: "预瞄",
                intro: {
                    name: "预瞄",
                    name2: "预",
                    content: function(storage, player){
                        var num = typeof storage == "number" ? storage : 0;
                        if(num > 0){
                            return "已预瞄<span style='color:#41e07e;font-size:1.5em;font-weight:bold;text-shadow:0 0 5px rgba(65,224,126,0.5);padding:0 2px;'>" + num + "</span>次";
                        }
                        return "尚未预瞄";
                    },
                },
                filter: function(event, player){
                    if(!player || !player.isAlive || !player.isAlive()) return false;
                    if(event.name == "phase"){
                        return !(player.getStat("damage") > 0);
                    }
                    return player.countMark("csh_yumiao") > 0;
                },
                content: function(){
                    "step 0"
                    if(trigger.name == "phase"){
                        player.addMark("csh_yumiao", 1);
                        game.broadcastAll(function(){
                            game.playAudio("");
                        });
                        event.finish();
                        return;
                    }
                    "step 1"
                    var num = player.countMark("csh_yumiao");
                    if(num > 0){
                        player.logSkill("csh_yumiao");
                        player.removeMark("csh_yumiao", num);
                        if(player.countMark("csh_yumiao") <= 0){
                            lib.cshUnmark(player, "csh_yumiao")
                            // 预瞄技能本身常驻，清的是标记层；再 mark 回空状态由引擎处理
                            try { if (typeof player.updateMarks === "function") player.updateMarks(); } catch (e2) {}
                        }
                        if(!trigger.numFixed) trigger.num += num;
                    }
                },
                "_priority": 10,
                "skill_id": "csh_yumiao",
            },
    "csh_liangwang": {
                group: ["csh_liangwang_add","csh_yinkui"],
                mod: {
                    targetInRange: function(card){
                        if(card.name=='sha') return true;
                    },
                },
                trigger: {
                    player: "gainAfter",
                    global: "loseAsyncAfter",
                },
                forced: true,
                filter: function(event,player){
                    var cards=event.getg(player);
                    if(!cards.length) return false;
                    return game.hasPlayer(current=>{
                        if(current==player) return false;
                        return event.getl(current).cards2.length;
                    });
                },
                content: function(){
                    'step 0'
                    var targets=game.filterPlayer(current=>{
                        if(current==player) return false;
                        return trigger.getl(current).cards2.length;
                    });
                    var target=targets[0];
                    player.changeGroup(target.group);
                    player.popup(target.group+'2',get.groupnature(target.group,'raw'));
                    if(target.group=='shen'){
                        player.changeSkin({characterName:'csh_maochao'},'csh_maochao_shen');
                    }
                    else{
                        player.changeSkin({characterName:'csh_maochao'},'csh_maochao');
                    }
                    // 神势力浮动金芒：广播全端挂载/卸载
                    game.broadcastAll(function (p, on) {
                        if (lib.cshMcShenAura) lib.cshMcShenAura(p, on);
                    }, player, target.group == 'shen');
                },
                subSkill: {
                    add: {
                        trigger: {
                            source: "damageBegin1",
                        },
                        filter: function(event,player){
                            if(!event.card||!['sha'].contains(event.card.name)||event.getParent().type!='card') return false;
                            return event.player.group==player.group;
                        },
                        forced: true,
                        content: function(){
                            'step 0'
                            trigger.num++;
                            var group='shen';
                            player.changeGroup(group);
                            player.popup(group+'2',get.groupnature(group,'raw'));
                            player.changeSkin({characterName:'csh_maochao'},'csh_maochao_shen');
                            // 神势力浮动金芒：广播全端挂载
                            game.broadcastAll(function (p) {
                                if (lib.cshMcShenAura) lib.cshMcShenAura(p, true);
                            }, player);
                        },
                        sub: true,
                        "_priority": 0,
                        sourceSkill: "csh_liangwang",
                        "skill_id": "csh_liangwang_add",
                    },
                },
                "_priority": 0,
                "skill_id": "csh_liangwang",
            },
    "csh_chaogong": {
                enable: "phaseUse",
                usable: 1,
                filterTarget: function (card, player, target) {
                    if (target === player) return false;
                    if (target.hasSkill("csh_chaogong_state")) return false;
                    if (typeof target.inRange != "function") return false;
                    return target.inRange(player);
                },
                selectTarget: 1,
                async content(event, trigger, player) {
                    const target = event.targets && event.targets[0];
                    if (!target) return;
                    player.logSkill("csh_chaogong", target);
                    const key = player.playerid || player;
                    target.storage.csh_chaogong_state = key;
                    if (player.playerid && target.syncStorage) target.syncStorage("csh_chaogong_state");
                    target.addSkill("csh_chaogong_state");
                    game.log(player, "嘲攻了", target);
                    await target.disableEquip([3, 4]);
                },
                ai: {
                    // 无脑对敌人使用嘲攻，优先保护队友（对能发动的敌人高优先级）
                    order: function () {
                        return 9.5;
                    },
                    result: {
                        player: function (player, target) {
                            if (!target) return 0;
                            var att = get.attitude(player, target);
                            if (att > 0) return -15;
                            // 无脑嘲敌人：基础高分 + 残血加成，确保主动发动
                            var selfLow = player.hp <= 2 ? 2.5 : player.hp <= 3 ? 1.5 : 1.0;
                            return 4.0 + selfLow;
                        },
                        target: function (player, target) {
                            var att = get.attitude(player, target);
                            if (att > 0) return -25;
                            if (att === 0) return -5;
                            // 基础：态度越敌对越高
                            var val = get.threaten(target) * 2.2 - att * 0.85;
                            // 手牌/装备多 = 被嘲后浪费更多进攻资源
                            val += Math.min(4, target.countCards("h") * 0.35);
                            val += target.countCards("e") * 0.4;
                            // 有坐骑：废除收益
                            if (target.getEquip(3) || target.getEquip(4)) val += 3.5;
                            // 攻击范围内能砍到自己的主C
                            var canHit = false;
                            try {
                                if (typeof target.inRangeOf === "function") canHit = target.inRangeOf(player);
                                else if (typeof player.inRange === "function") canHit = player.inRange(target) && target.inRange(player);
                            } catch (e) {}
                            if (typeof target.inRange === "function" && target.inRange(player)) {
                                val += 2.5;
                                if (target.hp >= 3 && target.countCards("h") >= 2) val += 1.5;
                            }
                            // 残血敌人：嘲住防止其收割队友（其刀只能砍拉莫斯）
                            if (target.hp === 1) val += 1.2;
                            if (target.hp === 2) val += 0.6;
                            // 已有嘲则不会进 filter；双重保险
                            if (target.hasSkill && target.hasSkill("csh_chaogong_state")) val -= 20;
                            // 桃/酒多的续航型略降（嘲住也难快速击杀）
                            var tao = 0;
                            try {
                                tao = target.countCards("h", function (c) {
                                    return get.name(c) === "tao" || get.name(c) === "jiu";
                                });
                            } catch (e2) {}
                            if (tao >= 2) val -= 0.8;
                            return val;
                        },
                    },
                    expose: 0.25,
                },
                "skill_id": "csh_chaogong",
                subSkill: {
                    state: {
                        charlotte: true,
                        forced: true,
                        // 被标记者死亡后仍需触发自身 dieAfter 解除（绕过 filterTrigger 的 isDead 前置检查）
                        forceDie: true,
                        popup: false,
                        mark: true,
                        marktext: "嘲讽",
                        intro: {
                            name: "嘲攻",
                            content: function (storage, player) {
                                return "你被嘲攻：你使用牌只能以拉莫斯为目标，且你的坐骑栏被废除。当你对拉莫斯造成伤害后，或你与拉莫斯中任一名角色死亡时，此状态解除并恢复坐骑栏。";
                            },
                        },
                        mod: {
                            playerEnabled: function (card, player, target) {
                                if (target === player) return;
                                var pid = player.storage.csh_chaogong_state;
                                if (!pid) return;
                                var lamosi = typeof pid === "string" ? game.findPlayer(function (p) {
                                    return p.playerid === pid;
                                }, true) : pid;
                                if (lamosi && lamosi.isIn() && target !== lamosi) return false;
                            },
                        },
                        trigger: {
                            global: ["damageEnd", "dieAfter"],
                        },
                        filter: function (event, player, name) {
                            var pid = player.storage.csh_chaogong_state;
                            if (!pid) return false;
                            var lamosi = typeof pid === "string" ? game.findPlayer(function (p) {
                                return p.playerid === pid;
                            }, true) : pid;
                            if (name === "dieAfter") {
                                // 双向语义：拉莫斯或被标记者任一死亡即解除；离线端 findPlayer 可能查不到存活对象，退回 playerid 比对
                                if (event.player === player) return true;
                                if (lamosi) return event.player === lamosi;
                                return typeof pid === "string" ? event.player.playerid === pid : event.player === pid;
                            }
                            if (name === "damageEnd") {
                                // 单向语义：被标记者对拉莫斯造成伤害后解除
                                return lamosi && event.source === player && event.player === lamosi && event.num > 0;
                            }
                            return false;
                        },
                        content: function () {
                            "step 0";
                            if (!player.storage.csh_chaogong_state) return;
                            player.storage.csh_chaogong_state = 0;
                            if (player.playerid && player.syncStorage) player.syncStorage("csh_chaogong_state");
                            player.removeSkill("csh_chaogong_state");
                            game.log(player, "的", "#g【嘲攻】", "状态解除了");
                        },
                        onremove: function (player) {
                            player.storage.csh_chaogong_state = 0;
                            if (typeof player.syncStorage === "function") player.syncStorage("csh_chaogong_state");
                            player.enableEquip(3, 4);
                        },
                        "skill_id": "csh_chaogong_state",
                        "_priority": 0,
                    },
                },
                "_priority": 0,
            },
    "csh_daxiao": {
                enable: "phaseUse",
                usable: 1,
                filter: function (event, player) {
                    return game.hasPlayer(current => lib.skill.csh_daxiao.filterTarget(null, player, current));
                },
                filterTarget: function (card, player, target) {
                    return player != target && !(target.storage.csh_daxiao_countdown && target.storage.csh_daxiao_countdown.length > 0);
                },
                content: function () {
                    "step 0";
                    target.judge(card => -2 / Math.sqrt(get.number(card, false))).set("judge2", result => result.bool === false);
                    "step 1";
                    target.addSkill("csh_daxiao_countdown");
                    if (!target.storage.csh_daxiao_countdown) {
                        target.storage.csh_daxiao_countdown = [];
                    }
                    target.storage.csh_daxiao_countdown.push(player.playerid, result.suit, result.number);
                    // 联机同步：印记计数在客机端显示
                    target.syncStorage("csh_daxiao_countdown");
                    target.markSkill("csh_daxiao_countdown");
                },
                ai: {
                    expose: 0.3,
                    order: 9,
                    result: {
                        target: function (player, target) {
                            // 纯负面印记：严禁挂友军；中立也降权
                            var att = get.attitude(player, target);
                            if (att > 0) return -20;
                            if (att === 0) return -4;
                            let num = -3;
                            if (target.hp <= 2) num -= 1.5;
                            if (target.hp <= 1) num -= 2;
                            if (target.hasSkillTag("maixie") || target.hasSkillTag("maixie_hp")) {
                                num += 1.2;
                            }
                            return num;
                        },
                        player: function (player, target) {
                            // 仅当存在可挂的敌人时才考虑发动；无敌人则坚决不开
                            if (!game.hasPlayer(current => {
                                return current !== player &&
                                    get.attitude(player, current) < 0 &&
                                    !(current.storage.csh_daxiao_countdown && current.storage.csh_daxiao_countdown.length > 0);
                            })) {
                                return -10;
                            }
                            if (target && get.attitude(player, target) >= 0) return -10;
                            if (game.hasPlayer(current => {
                                return current !== player &&
                                    get.attitude(player, current) < 0 &&
                                    current.hp <= 3 &&
                                    !(current.storage.csh_daxiao_countdown && current.storage.csh_daxiao_countdown.length > 0);
                            })) {
                                return 1.2;
                            }
                            return 0.6;
                        },
                    },
                    threaten: 1.4,
                },
                subSkill: {
                    countdown: {
                        trigger: {
                            player: "useCardAfter",
                        },
                        mark: true,
                        marktext: "🤣",
                        silent: true,
                        forced: true,
                        charlotte: true,
                        intro: {
                            markcount: function (storage) {
                                if (!storage || !storage.length) return 0;
                                var list = storage.filter((_, i) => i % 3 == 2);
                                return Math.min.apply(null, list);
                            },
                            content: function (storage, player) {
                                if (!storage || !storage.length) return;
                                var str = "使用";
                                str += get.cnNumber(
                                    Math.min.apply(null, storage.filter((_, i) => i % 3 == 2))
                                ) + "张牌后，或使用一张";
                                for (var i = 0; i < storage.length / 3; i++) {
                                    str += get.translation(storage[i * 3 + 1]) + "、";
                                }
                                str = str.slice(0, -1);
                                str += "后，进行残酷的选择！";
                                return str;
                            },
                        },
                        filter: function (event, player) {
                            return player.getStorage("csh_daxiao_countdown").length > 0;
                        },
                        async content(event, trigger, player) {
                            const storage = player.storage.csh_daxiao_countdown;
                            if (!storage || !storage.length) return;

                            // 更新所有印记计数
                            for (let i = 0; i < storage.length / 3; i++) {
                                if (storage[i * 3 + 1] == get.suit(trigger.card, player)) {
                                    storage[i * 3 + 2] = 0;
                                } else {
                                    storage[i * 3 + 2]--;
                                }
                            }
                            // 联机同步：计数变化同步到客机
                            player.syncStorage("csh_daxiao_countdown");
                            player.markSkill("csh_daxiao_countdown");

                            // 循环处理所有已触发的印记（支持同时多个）
                            while (true) {
                                // 找第一个计数 ≤ 0 的印记
                                let idx = -1;
                                for (let i = 0; i < storage.length / 3; i++) {
                                    if (storage[i * 3 + 2] <= 0) {
                                        idx = i;
                                        break;
                                    }
                                }
                                if (idx === -1) break;

                                // 弹出选择（联机真人/AI都能正常触发）
                                const choices = [
                                    "减1点体力上限，弃置一张牌",
                                    "翻面，然后随机封印自己一个技能直到翻回正面",
                                ];
                                const control = await player
                                    .chooseControl(choices)
                                    .set("prompt", "【大笑】请选择")
                                    .set("ai", () => {
                                        // 扣上限代价细算：体力<上限时仅弃1牌不掉血（低代价）；体力=上限时连带扣1血
                                        // 翻面代价：跳过整轮+随机封技；上限≤2再扣有暴毙风险
                                        const player = _status.event.player;
                                        const flip = "翻面，然后随机封印自己一个技能直到翻回正面";
                                        if (player.maxHp <= 2) return flip;
                                        if (player.hp >= player.maxHp && player.hp <= 2) return flip;
                                        // 未受伤或血量充裕：扣上限不危及生命且无翻面损失，代价更小
                                        return "减1点体力上限，弃置一张牌";
                                    })
                                    .forResult();

                                const choice = control.control;

                                if (choice === choices[0]) {
                                    // 选项①
                                    player.loseMaxHp();
                                    if (player.countCards("he") > 0) {
                                        await player.chooseToDiscard("he", true, "请弃置一张牌");
                                    }
                                } else {
                                    // 选项②：翻面 + 随机封印一个技能直到翻回正面
                                    if (!player.isTurnedOver()) {
                                        await player.turnOver();
                                    }
                                    var sealable = player.skills.filter(function (skill) {
                                        if (skill == "csh_daxiao_countdown") return false;
                                        if (player.isTempBanned(skill)) return false;
                                        var info = get.info(skill);
                                        if (!info) return false;
                                        if (info.charlotte || info.hiddenSkill || info.equipSkill || info.persevereSkill || info.sub) return false;
                                        // 纯印记类技能（无触发/启用/修饰/衍生）封印无意义
                                        if (!info.trigger && !info.enable && !info.mod && !info.group) return false;
                                        return true;
                                    });
                                    if (sealable.length) {
                                        var sealed = sealable[Math.floor(Math.random() * sealable.length)];
                                        // 引擎原生tempBanSkill：封锁主动使用与被动触发（expandSkills连带group子技）
                                        // 到期{player:"turnOver"}=其下次翻面事件（回合开始翻回正面时）自动解除，storage联机自动同步
                                        player.tempBanSkill(sealed, { player: "turnOver" });
                                    }
                                }

                                // 移除当前印记
                                storage.splice(idx * 3, 3);
                                // 联机同步：印记移除后同步到客机
                                player.syncStorage("csh_daxiao_countdown");
                                player.markSkill("csh_daxiao_countdown");
                            }

                            // 全部处理完后清理
                            if (!storage.length) {
                                player.removeSkill("csh_daxiao_countdown");
                                delete player.storage.csh_daxiao_countdown;
                                player.syncStorage("csh_daxiao_countdown");
                            } else {
                                player.markSkill("csh_daxiao_countdown");
                            }
                        },
                        ai: {
                            // 被挂大笑：尽量避开触发印记；必要时才出杀/桃
                            effect: {
                                player_use: function (card, player, target) {
                                    if (typeof card != "object") return;
                                    var storage = player.getStorage("csh_daxiao_countdown");
                                    if (!storage || !storage.length) return;
                                    var minCount = 99, matchSuit = false;
                                    for (var i = 0; i < storage.length / 3; i++) {
                                        var suit = storage[i * 3 + 1];
                                        var cnt = storage[i * 3 + 2];
                                        if (cnt < minCount) minCount = cnt;
                                        if (get.suit(card, player) == suit) matchSuit = true;
                                    }
                                    var willTrigger = minCount <= 1 || matchSuit;
                                    if (!willTrigger) {
                                        // 安全出牌：略微鼓励非触发花色
                                        return [1.05, 0.05];
                                    }
                                    // 即将触发：仅允许关键操作
                                    if (get.tag(card, "save") && (player.isDying() || player.hp <= 1)) {
                                        return [1, 0.5]; // 保命优先
                                    }
                                    if (get.tag(card, "damage") && target && get.attitude(player, target) < 0) {
                                        // 能斩杀才值得触发
                                        if (target.hp <= 1 || (target.hp <= 2 && get.tag(card, "damage") >= 2)) {
                                            return [1, -0.3];
                                        }
                                        return [0.4, -1.2];
                                    }
                                    // 无懈/闪等响应：仍可出，但降权
                                    if (get.name(card) == "wuxie" || get.name(card) == "shan") {
                                        return [0.8, -0.5];
                                    }
                                    // 其它主动出牌：强烈抑制，但不完全锁死（避免 AI 卡死）
                                    if (minCount <= 1) return [0.15, -2.5];
                                    if (matchSuit) return [0.25, -2.0];
                                    return [0.5, -1.0];
                                },
                                // 被杀时：有闪尽量出，不因大笑过度放弃防御
                                target: function (card, player, target) {
                                    var storage = target.getStorage && target.getStorage("csh_daxiao_countdown");
                                    if (!storage || !storage.length) return;
                                    if (card.name == "sha" && target.countCards("h", "shan")) {
                                        return [1, 0.1]; // 仍应出闪
                                    }
                                },
                            },
                        },
                        sub: true,
                        sourceSkill: "csh_daxiao",
                        popup: false,
                        "_priority": 1,
                        "skill_id": "csh_daxiao_countdown",
                    },
                },
                "skill_id": "csh_daxiao",
                "_priority": 0,
            },
    "csh_renjin": {
                zhuanhuanji: true,
                mark: true,
                marktext: "忍禁",
                intro: {
                    name: "忍禁",
                    content: function (storage) {
                        return storage ? "当前状态：阴——咒印" : "当前状态：阳——千鸟";
                    },
                },
                group: ["csh_qianniao", "csh_zhouyin"],
                subSkill: {
                    used: {
                        charlotte: true,
                    },
                    hand: {
                        charlotte: true,
                        mod: {
                            maxHandcard: function (player, num) {
                                return num + (player.storage.csh_zhouyin_x || 0);
                            },
                        },
                    },
                },
                "_priority": 0,
                "skill_id": "csh_renjin",
            },
    "csh_xiansha": {
                trigger: {
                    player: "phaseJieshuBegin",
                },
                direct: true,
                filter: function (event, player) {
                    if ((player.storage.csh_fangyuan_niliu_state || 0) > 0) return false;
                    return game.hasPlayer(current => current.countCards("h") > 0) &&
                           game.hasPlayer(current => current !== player && player.canUse({ name: "csh_xiandaoshazhao" }, current, false));
                },
                content: async function (event, trigger, player) {
                    // 防御性检查：找不到【仙道杀招】的合法目标时不发动，避免白白付出置顶手牌代价
                    if (!game.hasPlayer(current => current !== player && player.canUse({ name: "csh_xiandaoshazhao" }, current, false))) return;
                    // 第一步：选择将随机手牌置于牌堆顶的角色
                    const { bool, targets } = await player.chooseTarget(
                        "仙杀：令一名角色将随机一张手牌置于牌堆顶",
                        (card, player, target) => target.countCards("h") > 0
                    ).set("ai", function (target) {
                        const player = _status.event.player;
                        let att = get.attitude(player, target);

                        // 优先自己放杀（配合仙道杀招）；仅当场上存在可杀的敌方目标时才给高分
                        if (target === player) {
                            const hasEnemy = game.hasPlayer(current => current !== player && get.attitude(player, current) < 0 && player.canUse({ name: "csh_xiandaoshazhao" }, current, false));
                            if (hasEnemy && player.countCards("h", { name: "sha" }) > 0) {
                                return 14 + player.countCards("h", { name: "sha" }) * 2.5;
                            }
                            return hasEnemy ? 2 : 1;
                        }
                        // 拆敌方
                        if (att < 0) {
                            return 7 + target.countCards("h") * 0.9 + (target.countCards("h") >= 4 ? 2.5 : 0);
                        }
                        // att === 0（身份未明）：仅当其可作为仙道杀招目标时视为潜在敌人，避免开局误拆中立/潜在队友
                        if (att === 0) {
                            if (player.canUse({ name: "csh_xiandaoshazhao" }, target, false)) {
                                return 4 + target.countCards("h") * 0.8;
                            }
                            return -2;
                        }
                        // 队友低优先
                        return -4;
                    }).forResult();

                    if (!bool || !targets || !targets.length) return;

                    const target1 = targets[0];
                    const cards = target1.getCards("h").randomGets(1);

                    if (cards.length) {
                        // 联机更稳定的置顶写法
                        await target1.lose(cards, ui.cardPile, "insert");
                        target1.$throw(cards, 1000);
                        game.log(target1, "将一张手牌置于了牌堆顶");
                        game.delayx(0.5);
                    }

                    // 第二步：选择【仙道杀招】的目标
                    const { bool: bool2, targets: targets2 } = await player.chooseTarget(
                        "仙杀：视为使用【仙道杀招】",
                        (card, player, target) => {
                            return target !== player && player.canUse({ name: "csh_xiandaoshazhao" }, target, false);
                        }
                    ).set("ai", function (target) {
                        const player = _status.event.player;
                        if (get.attitude(player, target) > 0) return -10;
                        let eff = get.effect(target, { name: "csh_xiandaoshazhao" }, player, player) + 1.2;

                        if (target.countCards("h") <= 1) eff += 2;
                        if (target.hp <= 2) eff += 1.5;
                        if (player.hp === 1) eff -= 2;   // 残血保护
                        return eff;
                    }).forResult();

                    if (!bool2 || !targets2 || !targets2.length) return;

                    const target2 = targets2[0];
                    // 仅视为使用虚拟【仙道杀招】，不再 createCard 挂进 cards（避免「真牌+虚拟」双图）
                    game.log(player, "视为使用了", "#y【仙道杀招】");
                    const card = { name: "csh_xiandaoshazhao", isCard: true };

                    const before = player.getHistory("sourceDamage").filter(evt => evt.card).length;

                    const next = player.useCard(card, target2, false);
                    await next;

                    // 判断此牌是否造成伤害
                    const after = player.getHistory("sourceDamage").filter(evt => evt.card).length;
                    const causedDamage = after > before;

                    if (!causedDamage && player.isIn()) {
                        await player.loseHp();
                        player.gainMaxHp();
                        game.log(player, "因", "#g【仙杀】", "未造成伤害，失去了", "#y1点体力", "，增加了", "#y1点体力上限");
                    }
                },
                ai: {
                    threaten: 1.8,
                    expose: 0.35,
                    order: 8.5,
                    result: {
                        player: function (player) {
                            if (player.hp <= 1) return 0;
                            // 敌人门控：身份局开局 attitude 全 0 时找不到敌人，不发动
                            if (!game.hasPlayer(current => current !== player && get.attitude(player, current) < 0 && player.canUse({ name: "csh_xiandaoshazhao" }, current, false))) return 0;
                            if (player.hp <= 2) return 0.35;

                            const hasSha = player.countCards("h", { name: "sha" }) > 0;
                            const hasGoodTarget = game.hasPlayer(current => {
                                return current !== player && get.effect(current, { name: "csh_xiandaoshazhao" }, player, player) > 1.8;
                            });

                            if (!hasGoodTarget) return hasSha ? 1.8 : 1.4;
                            return hasSha ? 2.6 : 2.0;
                        },
                    },
                },
                "skill_id": "csh_xiansha",
                "_priority": 0,
            },
    "cshex_yaoji": {
			trigger: { global: "useCardAfter" },
			mark: true,
			intro: {
				content(storage, player) {
					const used = cshexRoundUsed(player, YAOJI);
					if (used >= YAOJI_LIMIT) return "本轮已发动";
					return `本轮还可发动${get.cnNumber(YAOJI_LIMIT - used)}次`;
				},
			},
			filter(event, player) {
				if (!event.player || event.player === player || event.player.isDead()) return false;
				if (cshexRoundUsed(player, YAOJI) >= YAOJI_LIMIT) return false;
				// 至少要有一个能产生实际效果的对象：自己是摸牌，别人得手里有牌
				return cshexAdjacentOf(event.player).some((target) => target === player || target.countCards("h") > 0);
			},
			async content(event, trigger, player) {
				cshexAddRoundUse(player, YAOJI);

				const candidates = cshexAdjacentOf(trigger.player).filter((target) => target === player || target.countCards("h") > 0);
				const choose = await player
					.chooseTarget(get.prompt(YAOJI), (card, player2, target) => candidates.includes(target))
					.set("ai", (target) => (target === player ? 9 : 4 + target.countCards("h") * 0.05))
					.forResult();
				if (!choose.bool) return;

				const target = choose.targets[0];
				const hand = target.getCards("h");
				if (hand.length) target.showCards(hand, get.translation(YAOJI));

				// 展示的是自己：摸两张，然后可以再使用一张手牌（两张是加法，不是替换）
				if (target === player) {
					await player.draw(2);
					await player.chooseToUse(`${get.prompt(YAOJI)}：你可以使用一张手牌`).forResult();
					return;
				}

				if (!hand.length) return;

				// 使用他人手牌：先取得再走引擎原生出牌流程。
				// 距离、次数、目标合法性全部由引擎判定，不在技能里复写规则。
				await player.gain(hand, "gain2");
				const use = await player.chooseToUse(`${get.prompt(YAOJI)}：选择其中一张牌使用`, (card) => hand.includes(card)).forResult();

				// 没用掉的牌退回原主
				const used = (use && use.cards) || [];
				const back = hand.filter((card) => !used.includes(card) && player.getCards("h").includes(card));
				if (back.length) await target.gain(back, "gain2");
			},
			ai: { threaten: 2.8 },
		},
    "cshex_juedao": {
			trigger: { player: "useCardAfter" },
			filter(event, player) {
				// 回合外：当前回合角色不是自己
				const phase = _status.currentPhase;
				if (!phase || phase === player) return false;
				// 至少有一项能做，否则不触发
				const canMove = game.hasPlayer((current) => current.countCards("ej") > 0);
				const canDiscard = game.hasPlayer((current) => current !== player && current.countCards("h") > 0);
				return canMove || canDiscard;
			},
			async content(event, trigger, player) {
				const canMove = game.hasPlayer((current) => current.countCards("ej") > 0);
				const canDiscard = game.hasPlayer((current) => current !== player && current.countCards("h") > 0);
				const controls = [];
				if (canMove) controls.push("移动场上的一张牌");
				if (canDiscard) controls.push("弃置一张手牌");
				if (!controls.length) return;

				let picked = controls[0];
				if (controls.length > 1) {
					const choice = await player.chooseControl(controls).set("prompt", get.prompt(JUEDAO)).forResult();
					picked = choice.control;
				}

				if (picked === "移动场上的一张牌") {
					await player.moveCard(true);
					return;
				}

				const discard = await player
					.chooseTarget(`${get.prompt(JUEDAO)}：弃置一名其他角色的一张手牌`, (card, player2, target) => target !== player && target.countCards("h") > 0)
					.set("ai", (target) => -target.countCards("h"))
					.forResult();
				if (!discard.bool) return;
				await player.discardPlayerCard(discard.targets[0], "h", true);
			},
			ai: { threaten: 2 },
		},
    "csh_wanshi": {
                locked: true,
                group: ["csh_wanshi_qilin", "csh_wanshi_tengjia1", "csh_wanshi_tengjia2", "csh_wanshi_tengjia3"],
                init(player, skill) {
                    // 第三参为replace：true会先removeExtraEquip清掉本技能全部视为装备
                    // 若两次都传true，第二次会把第一次的麒麟弓清掉，导致装备栏只显示藤甲
                    player.addExtraEquip(skill, "qilin", true, (player2) => player2.hasEmptySlot(1) && lib.card.qilin);
                    player.addExtraEquip(skill, "tengjia", false, (player2) => player2.hasEmptySlot(2) && lib.card.tengjia);
                },
                onremove(player, skill) {
                    player.removeExtraEquip(skill);
                },
                mod: {
                    attackRange(player, num) {
                        if (player.hasEmptySlot(1)) return num + 4;
                    },
                },
                subSkill: {
                    qilin: {
                        equipSkill: true,
                        noHidden: true,
                        inherit: "qilin_skill",
                        filter(event, player) {
                            return lib.skill.qilin_skill.filter(event, player) && player.hasEmptySlot(1);
                        },
                    },
                    tengjia1: {
                        equipSkill: true,
                        noHidden: true,
                        inherit: "tengjia1",
                        filter(event, player) {
                            return lib.skill.tengjia1.filter(event, player) && player.hasEmptySlot(2);
                        },
                        ai: {
                            effect: {
                                target(card, player, target, current) {
                                    if (!target.hasEmptySlot(2) || target.hasSkillTag("unequip2")) return;
                                    return lib.skill.tengjia1.ai.effect.target.apply(this, arguments);
                                },
                            },
                        },
                    },
                    tengjia2: {
                        equipSkill: true,
                        noHidden: true,
                        inherit: "tengjia2",
                        filter(event, player) {
                            return lib.skill.tengjia2.filter(event, player) && player.hasEmptySlot(2);
                        },
                        ai: {
                            effect: {
                                target(card, player, target, current) {
                                    if (!target.hasEmptySlot(2) || target.hasSkillTag("unequip2")) return;
                                    return lib.skill.tengjia2.ai.effect.target.apply(this, arguments);
                                },
                            },
                        },
                    },
                    tengjia3: {
                        equipSkill: true,
                        noHidden: true,
                        inherit: "tengjia3",
                        filter(event, player) {
                            return lib.skill.tengjia3.filter(event, player) && player.hasEmptySlot(2);
                        },
                    },
                },
            },
    "csh_lieqiong": {
                trigger: { source: "damageSource" },
                filter(event, player) {
                    return event.player.isIn() && event.source != event.player;
                },
                positions: {
                    head: {
                        name: "天冲",
                        info: "令其失去所有体力，若其因此死亡，你增加1点体力上限",
                        css_male: { left: "50%", top: "14%" },
                        css_female: { left: "45%", top: "10%" },
                        async content(event, trigger, player) {
                            const { target } = event;
                            game.log(player, "击伤了", target, "的", "#y天冲");
                            if (target.getHp() > 0) {
                                await target.loseHp(target.getHp());
                                if (
                                    game.getGlobalHistory("everything", evt => {
                                        if (evt.name != "die" || evt.player != target) {
                                            return false;
                                        }
                                        return evt.reason?.getParent() == event;
                                    }).length > 0
                                ) {
                                    await player.gainMaxHp();
                                }
                            }
                        },
                    },
                    hand: {
                        name: "力烽",
                        info: "令其随机弃置一半手牌（向上取整）",
                        css_male: { left: "28%", top: "40%" },
                        css_female: { left: "72%", top: "40%" },
                        async content(event, trigger, player) {
                            const { target } = event;
                            game.log(player, "击伤了", target, "的", "#y力烽");
                            const cardx = target.getDiscardableCards(target, "h");
                            const num = Math.ceil(cardx.length / 2);
                            if (cardx.length) {
                                await target.discard(cardx.randomGets(num));
                            }
                        },
                    },
                    leg: {
                        name: "地机",
                        info: "令其下一次受到的伤害+1直到其下个回合结束",
                        css_male: { left: "35%", top: "80%" },
                        css_female: { left: "67%", top: "80%" },
                        async content(event, trigger, player) {
                            const { target } = event;
                            game.log(player, "击伤了", target, "的", "#y地机");
                            target.addTip("csh_lieqiong_leg", "裂穹 地机");
                            target
                                .when({
                                    player: ["damageBegin3", "phaseEnd"],
                                })
                                .step(async (event, trigger, player) => {
                                    player.removeTip("csh_lieqiong_leg");
                                    if (trigger.name == "damage") {
                                        trigger.num++;
                                    }
                                });
                        },
                    },
                    chest: {
                        name: "中枢",
                        info: "令其使用的下一张牌无效直到其回合结束",
                        css_male: { left: "50%", top: "30%" },
                        css_female: { left: "40%", top: "25%" },
                        async content(event, trigger, player) {
                            const { target } = event;
                            game.log(player, "击伤了", target, "的", "#y中枢");
                            target.addTip("csh_lieqiong_chest", "裂穹 中枢");
                            target
                                .when({
                                    player: ["useCard", "phaseEnd"],
                                })
                                .step(async (event, trigger, player) => {
                                    player.removeTip("csh_lieqiong_chest");
                                    if (trigger.name == "useCard") {
                                        trigger.targets.length = 0;
                                        trigger.all_excluded = true;
                                    }
                                });
                        },
                    },
                    abdomen: {
                        name: "气海",
                        info: "令其不能使用或打出红桃牌直到其下个回合结束",
                        css_male: { left: "50%", top: "42%" },
                        css_female: { left: "40%", top: "35%" },
                        async content(event, trigger, player) {
                            const { target } = event;
                            game.log(player, "击伤了", target, "的", "#y气海");
                            target.addTempSkill("csh_lieqiong_abdomen", { player: "phaseEnd" });
                        },
                    },
                },
                async cost(event, trigger, player) {
                    const target = trigger.player;
                    let list = Object.keys(lib.skill[event.skill].positions);
                    if (
                        !player.hasHistory("useSkill", evt => {
                            return evt.skill == event.skill && evt.targets?.includes(target);
                        })
                    ) {
                        list.remove("head");
                    }
                    if (!list.length) {
                        event.result = { bool: false };
                        return;
                    }
                    const result = await player
                        .chooseButton([
                            [
                                dialog => {
                                    dialog.forcebutton = true;
                                    dialog.classList.add("forcebutton");
                                    dialog.listen(() => {
                                        let allpos = dialog.querySelectorAll(".position");
                                        allpos.forEach(pos => pos.classList.remove("selected_cp"));
                                    });
                                    dialog.classList.add("dclieqiong", "fixed", "fullheight");
                                    const { target, list } = get.event();
                                    dialog.style.backgroundImage = `url(${lib.assetURL}image/card/yiwu_${target.hasSex("male") ? "male" : "female"}.png)`;
                                    const title = ui.create.div(".title", dialog);
                                    title.innerHTML = `裂穹：是否击伤${get.translation(target)}的一个部位？`;
                                    for (let pos of list) {
                                        let position = lib.skill.csh_lieqiong.positions[pos];
                                        let div = ui.create.div(".position", dialog, e => {
                                            e.stopPropagation();
                                            let allPosDiv = Array.from(dialog.querySelectorAll(".position"));
                                            allPosDiv.forEach(p => p.classList.remove("selected_cp"));
                                            div.classList.add("selected_cp");
                                            ui.selected.buttons = [div];
                                            ui.create.confirm("oc");
                                        });
                                        div.link = pos;
                                        let sex = target.hasSex("male") ? "male" : "female";
                                        div.css(position[`css_${sex}`] || {});
                                        div.setNodeIntro(position.name, position.info);
                                        div.style.setProperty("--info", `"【${position.name}】:${position.info}"`);
                                    }
                                },
                                "handle",
                            ],
                        ])
                        .set("target", target)
                        .set("list", list)
                        .set("processAI", () => {
                            const { player, target, list } = get.event();
                            if (get.attitude(player, target) > 0) {
                                return { bool: false };
                            } else {
                                return {
                                    bool: true,
                                    links: list.includes("head") ? ["head"] : ["abdomen"],
                                };
                            }
                        })
                        .set("switchToAuto", () => {
                            _status.event.result = "ai";
                            _status.event.dialog?.close();
                            ui.confirm?.close();
                        })
                        .forResult();
                    event.result = {
                        bool: result.bool,
                        targets: [target],
                        cost_data: result.links,
                    };
                },
                async content(event, trigger, player) {
                    const {
                        targets: [target],
                        cost_data: [position],
                    } = event;
                    game.broadcastAll(function (position) {
                        if (lib.config.background_speak) {
                            game.playAudio("skill", "dclieqiong_" + position);
                        }
                    }, position);
                    const positionObj = lib.skill[event.name].positions[position];
                    let next = game.createEvent(event.name + "_effect", false);
                    next.setContent(positionObj.content);
                    next.set("target", target);
                    next.set("player", player);
                    next.set("position", positionObj);
                    await next;
                },
                subSkill: {
                    abdomen: {
                        init(player, skill) {
                            player.addTip(skill, "裂穹 气海");
                        },
                        onremove(player, skill) {
                            player.removeTip(skill);
                        },
                        charlotte: true,
                        mark: true,
                        marktext: "创伤",
                        intro: {
                            name: "中伤 - 气海",
                            content: () => "不能使用或打出红桃牌",
                        },
                        mod: {
                            cardEnabled(card) {
                                if (get.suit(card) == "heart") {
                                    return false;
                                }
                            },
                            cardSavable(card) {
                                if (get.suit(card) == "heart") {
                                    return false;
                                }
                            },
                            cardRespondable(card) {
                                if (get.suit(card) == "heart") {
                                    return false;
                                }
                            },
                        },
                    },
                },
            },
    "csh_huangyuan": {
                enable: "phaseUse",
                usable: 1,
                filter(event, player) {
                    return player.countCards("h", c => get.type(c) === "basic") > 0 && player.countCards("h", c => get.type2(c) === "trick") > 0;
                },
                filterCard(card, player) {
                    const type = get.type2(card);
                    if (type === "basic") {
                        return !ui.selected.cards.some(c => get.type2(c) === "basic");
                    }
                    if (type === "trick") {
                        return !ui.selected.cards.some(c => get.type2(c) === "trick");
                    }
                    return false;
                },
                selectCard: 2,
                position: "h",
                complexCard: true,
                check(card) {
                    return 6 - get.value(card);
                },
                prompt: "煌元：弃置一张基本牌和一张锦囊牌，获得一张【丹】",
                async content(event, trigger, player) {
                    const num = 1 + Math.floor(Math.random() * 13);
                    const dan = (typeof lib.cshCreateCard === "function" ? lib.cshCreateCard("csh_dan", "heart", num) : game.createCard("csh_dan", "heart", num));
                    await player.gain(dan, "gain2");
                    game.log(player, "获得了", dan);
                },
                ai: {
                    order: 4,
                    result: {
                        player(player) {
                            // 有闲置牌再炼
                            if (player.hp <= 1 && !player.countCards("h", "tao")) return 2;
                            if (player.countCards("h") >= 5) return 1.2;
                            return 0.4;
                        },
                    },
                },
            },
    "csh_yetian": {
                locked: true,
                charlotte: true,
                trigger: { source: "damageBegin1" },
                filter(event, player) {
                    if (!event.card || get.name(event.card) !== "sha") return false;
                    const target = event.player;
                    if (!target || !target.isIn()) return false;
                    return player.hp <= target.hp || player.countCards("h") <= target.countCards("h");
                },
                forced: true,
                logTarget: "player",
                async content(event, trigger, player) {
                    const target = trigger.player;
                    const bool1 = target.hp >= player.hp;
                    const bool2 = target.countCards("h") >= player.countCards("h");
                    if (bool1) {
                        trigger.num++;
                        game.log(player, "发动", "#g【谒天】", "，此", "#g【杀】", "伤害", "#y+1");
                    }
                    if (bool2) {
                        if (bool1) {
                            player.popup("乘势", "fire");
                            game.log(player, "发动", "#g乘势", "，你回复1点体力并获得其弃置的牌");
                        }
                        player.when("useCardAfter").filter(evt => evt == trigger.getParent(2)).step(async (event2, trigger2, player2) => {
                            let result;
                            if (target.isIn() && target.countDiscardableCards(player2, "he")) {
                                result = await player2.discardPlayerCard(target, "he", true).forResult();
                                if (result && result.cards && result.cards.length) game.log(player2, "发动", "#g【谒天】", "，弃置了", target, "一张牌");
                            }
                            if (bool1) {
                                await player2.recover();
                                if (result && result.cards && result.cards.length) {
                                    await player2.gain(result.cards.filterInD("od"), "gain2");
                                }
                            }
                        });
                    }
                },
            },
    "csh_xiantu_mod": {
                charlotte: true,
                forced: true,
                priority: 7,
                silent: true,
                popup: false,
                mod: {
                    ignoredHandcard(card, player) {
                        if (get.itemtype(card) === "card" && card.hasGaintag("csh_xiantu_tag")) return true;
                    },
                    cardDiscardable(card, player, name) {
                        if (name === "phaseDiscard" && get.itemtype(card) === "card" && card.hasGaintag("csh_xiantu_tag")) return false;
                    },
                },
            },
    "csh_jiagiang_sha": {
                charlotte: true,
                onremove: true,
                mark: true,
                marktext: "架枪",
                intro: { name: "架枪", content: "本回合使用【杀】的次数+#" },
                mod: {
                    cardUsable(card, player, num) {
                        if (card && (card.name === "sha" || get.name(card) === "sha")) {
                            const extra = player.countMark("csh_jiagiang_sha") || 0;
                            return (typeof num === "number" ? num : 1) + extra;
                        }
                    },
                },
            },
    "csh_yinkui": {
                trigger: {
                    player: "phaseBegin",
                },
                frequent: true,
                filter: function(event,player){
                    if(player.countCards('e','baiyin')==0) return true;
                    return false;
                },
                content: function(){
                    'step 0'
                    if(player.countCards('e','baiyin')==0){
                        var card=get.cardPile('baiyin','field');
                        if(card){
                            player.gain(card,'gain2','log');
                        }
                        event.equipcard=card;
                    }
                    'step 1'
                    if(event.equipcard){
                        if(player.hasUseTarget(event.equipcard)){
                            var next=player.chooseToUse();
                            next.filterCard=function(card){
                                return card==event.equipcard;
                            };
                            next.prompt='是否使用'+get.translation(event.equipcard)+'？';
                        }
                    }
                },
                ai: {
                    threaten: 1.7,
                },
                priority: 3,
                "_priority": 300,
                "skill_id": "csh_yinkui",
            },
    "csh_qianniao": {
                enable: "phaseUse",
                filter: function (event, player) {
                    return !player.storage.csh_renjin && !player.hasSkill("csh_renjin_used");
                },
                filterCard: true,
                selectCard: 1,
                position: "he",
                check: function (card) {
                    return 8 - get.value(card);
                },
                filterTarget: function (card, player, target) {
                    return target !== player && player.inRange(target);
                },
                content: function () {
                    "step 0";
                    target.damage(player, 1, "thunder");
                    player.addTempSkill("csh_renjin_used", { player: "phaseEnd" });
                    player.changeZhuanhuanji("csh_renjin");
                    if (typeof lib.cshPlaySkin === "function") lib.cshPlaySkin(player, "csh_zuozhu", "csh_zuozhu_qianniao");
                    "step 1";
                    player.storage.csh_renjin_qn = (player.storage.csh_renjin_qn || 0) + 1;
                    player.syncStorage("csh_renjin_qn");
                    if (player.storage.csh_renjin_qn >= 2) {
                        player.storage.csh_renjin_qn = 0;
                        player.syncStorage("csh_renjin_qn");
                        // 必须是可用的实体锦囊结构（createCard+none 会生成失败/无法 gain）
                        // 「虚拟」仅表示衍生、不进标准牌堆，不是 suit=none
                        var card = null;
                        try {
                            if (typeof game.createCard2 === "function") {
                                card = game.createCard2("csh_qilin", "spade", 5);
                            }
                        } catch (e1) {}
                        if (!card) {
                            try {
                                card = game.createCard("csh_qilin", "spade", 5);
                            } catch (e2) {}
                        }
                        if (card) {
                            try {
                                card.storage = card.storage || {};
                                card.storage.csh_qilin = true;
                                // 离开手牌/弃置后不回流牌堆（衍生牌）
                                card.destroyed = "discardPile";
                            } catch (e3) {}
                            player.gain(card, "gain2");
                            game.log(player, "获得了衍生锦囊", "#g【麒麟】");
                        } else {
                            game.log(player, "〖千鸟〗兑换【麒麟】失败（卡牌未注册）");
                            console.log("[池子魔将] csh_qilin create failed", !!lib.card.csh_qilin);
                        }
                    }
                },
                ai: {
                    order: 6.5,
                    threaten: 1.3,
                    result: {
                        player: function (player, target) {
                            if (!target) return -1;
                            if (get.attitude(player, target) >= 0) return -1;
                            if (target.hp === 1) return 2;
                            return 1;
                        },
                        target: function (player, target) {
                            if (get.attitude(player, target) < 0) return -1.5;
                            return -2;
                        },
                    },
                },
                "_priority": 0,
                "skill_id": "csh_qianniao",
            },
    "csh_zhouyin": {
                enable: "phaseUse",
                filter: function (event, player) {
                    return player.storage.csh_renjin === true && !player.hasSkill("csh_renjin_used");
                },
                content: function () {
                    "step 0";
                    var x = lib.cshCampCount(); // 咒印摸牌数：场上势力（group）去重数
                    player.storage.csh_zhouyin_x = x;
                    player.syncStorage("csh_zhouyin_x");
                    player.draw(x);
                    player.addTempSkill("csh_renjin_hand", { player: "phaseEnd" });
                    player.addTempSkill("csh_renjin_used", { player: "phaseEnd" });
                    player.changeZhuanhuanji("csh_renjin");
                    if (typeof lib.cshPlaySkin === "function") lib.cshPlaySkin(player, "csh_zuozhu", "csh_zuozhu_zhouyin");
                },
                ai: {
                    order: function (item, player) {
                        if (!player) return 8;
                        return 7.5 + lib.cshCampCount() * 0.5 - player.countCards("h") * 0.4;
                    },
                    result: {
                        player: 1,
                    },
                },
                "_priority": 0,
                "skill_id": "csh_zhouyin",
            },
};

/* 技能引用到的扩展自带牌（原扩展没装时也要能打出） */
const CARDS = {
    "csh_xiandaoshazhao": {
                enable: true,
                type: "trick",
                selectTarget: 1,
                filterTarget: function (card, player, target) {
                    return player !== target;
                },
                content: async function (event, trigger, player) {
                    const target = event.target;
                    if (!player.isIn() || !target.isIn()) {
                        event.finish();
                        return;
                    }
            
                    // 亮出牌堆顶五张牌
                    event.showCards = get.cards(5, true);
                    await game.cardsGotoOrdering(event.showCards);
            
                    // 亮牌（联机同步）
                    await player.showCards(
                        event.showCards,
                        `${get.translation(player)}发动了「仙道杀招」`,
                        true
                    ).set("clearArena", false);
            
                    // 依次使用其中所有【杀】
                    if (player.isIn() && target.isIn() && event.showCards.length) {
                        for (const card of event.showCards.slice()) {
                            if (get.name(card) === "sha" && player.canUse(card, target, false)) {
                                event.showCards.remove(card);
                                await player.useCard(card, target, false);
                            }
                        }
                    }
            
                    // 联机强制清理亮牌界面
                    game.broadcastAll(ui.clear);
            
                    // 剩余牌置于牌堆底（联机稳定写法）
                    if (event.showCards.length) {
                        await game.cardsGotoPile(event.showCards);
                    }
                },
                ai: {
                    basic: {
                        useful: 4.5,
                        value: 3.5,
                    },
                    order: 4,
                    result: {
                        target: function (player, target) {
                            if (get.effect(target, { name: "sha" }, player, target) === 0) return 0;
                            return -2.6;
                        },
                    },
                    tag: {
                        respond: 1,
                        respondShan: 1,
                        damage: 1,
                    },
                },
                fullskin: true,
                image: "ext:无名海斗/assets/cardimg/csh_xiandaoshazhao_soft.png",
            },
    "csh_dan": {
                // 设计：不挂 recover（满血可自用）；不引入 nature；转交时清空 event.cards 以免进弃牌堆
                // 包内无「视为丹」；content 不做 isCard 强拦（避免实体牌标记差异误杀）
                fullskin: true,
                image: "ext:无名海斗/assets/cardimg/csh_dan_soft.png",
                type: "basic",
                enable: true,
                savable: true,
                deadTarget: true,
                selectTarget: 1,
                filterTarget(card, player, target) {
                    if (!target) return false;
                    const evt = _status.event;
                    // 濒死：濒死角色
                    if (evt && (evt.type === "dying" || (typeof evt.getParent === "function" && evt.getParent("dying")))) {
                        const dying = evt.dying || (evt.getParent && evt.getParent("dying") && evt.getParent("dying").player);
                        if (dying) return target === dying;
                        return target.isIn() && target.hp <= 0;
                    }
                    // 复活
                    if (typeof target.isDead === "function" && target.isDead()) {
                        return target !== player;
                    }
                    // 出牌：自己（含满血）或其它存活（转交）
                    if (target === player) return true;
                    return typeof target.isIn === "function" && target.isIn();
                },
                modTarget(card, player, target) {
                    if (!target) return false;
                    if (typeof target.isDead === "function" && target.isDead()) return target !== player;
                    if (target === player) return true;
                    return !!(target.isIn && target.isIn());
                },
                async content(event, trigger, player) {
                    const cards = (event.cards || []).filter(c => c && get.itemtype(c) === "card");
                    const target = event.target || player;
                    if (!target) return;

                    // ④ 复活
                    if (typeof target.isDead === "function" && target.isDead()) {
                        const newMax = Math.max(1, (target.maxHp || 1) - 1);
                        if (typeof target.reviveEvent === "function") await target.reviveEvent(1);
                        else await target.revive(1);
                        if (target.maxHp > newMax) await target.loseMaxHp(target.maxHp - newMax);
                        if (target.hp !== 1) {
                            if (typeof target.changeHp === "function") {
                                target.changeHp(1 - target.hp);
                            } else if (target.hp < 1) {
                                await target.recover(1 - target.hp);
                            } else if (target.hp > 1) {
                                await target.loseHp(target.hp - 1);
                            }
                        }
                        game.log(target, "因", "#y【丹】", "复活");
                        return;
                    }

                    // ② 转交
                    if (target !== player && target.isIn()) {
                        const giveCards = cards.length ? cards.slice() : [];
                        event.cards = [];
                        if (giveCards.length) {
                            if (typeof player.give === "function") {
                                await player.give(giveCards, target);
                            } else {
                                await target.gain(giveCards, player, "give");
                            }
                            game.log(player, "将", "#y【丹】", "交给了", target);
                        }
                        await player.draw();
                        return;
                    }

                    // ① / ③ 服用：先上限再回血（满血可）
                    await target.gainMaxHp(1);
                    await target.recover(1);
                },
                ai: {
                    basic: {
                        order(card, player) {
                            if (!player) player = _status.event && _status.event.player;
                            if (player && game.dead && game.dead.some(d => get.attitude(player, d) > 2)) return 9;
                            if (player && player.hasSkillTag && player.hasSkillTag("pretao")) return 8;
                            return 10;
                        },
                        useful: [11, 10, 9],
                        value: [11, 10, 9],
                    },
                    result: {
                        target(player, target) {
                            if (!target) return 0;
                            const att = get.attitude(player, target);
                            if (typeof target.isDead === "function" && target.isDead()) {
                                if (att <= 0) return -15;
                                if (target.identity === "nei") return 0.5;
                                return 6 + (target.isZhu || target.identity === "zhu" ? 4 : 0);
                            }
                            if (target !== player) {
                                if (att <= 0) return -6;
                                let v = 1.5;
                                if (target.hp <= 1) v += 2.5;
                                if (target.hp < target.maxHp) v += 1;
                                return v;
                            }
                            let v = 3.2;
                            if (target.hp < target.maxHp) v += 3;
                            if (target.hp <= 1) v += 5;
                            return v;
                        },
                        player(player, target) {
                            if (target && target !== player && target.isIn()) return 1.2;
                            return 0;
                        },
                    },
                    tag: {
                        save: 1,
                    },
                },
            },
};

/* 名字 + 描述：只在引擎缺键时补，装了原扩展不覆盖 */
const TRANSLATE = {
    "csh_wanglie": ["往烈", "当你使用【杀】指定目标后，你可以令其展示所有手牌，然后其选择<span style='color:#bd7ce0'>弃置</span>全部区域内一种颜色的牌，然后你摸等同于<span style='color:#bd7ce0'>弃置</span>牌数量的牌。"],
    "csh_liegong": ["烈弓", "<span style='color:#e8c872;'>①</span>每当你使用牌、或成为其他角色使用牌的目标后，你获得X点<span style='color:#41e07e;'><b>弦</b></span>（X为该牌点数，弦上限为100）。<br><span style='color:#e8c872;'>②</span>出牌阶段内，当你使用【杀】指定<span style='color:#ff5733;'><b>唯一目标</b></span>后，你可以<span style='color:#ff5733;'><b>释放所有弦</b></span>，根据释放弦数获得对应效果。"],
    "csh_zhangxingcai_qiangwu": ["枪舞", "锁定技。①你的黑色【杀】不可被响应；②你的红色【杀】<span style='color:#e74c3c'>伤害</span>+1。"],
    "csh_huanxiang": ["幻像", "锁定技，①你的回合结束后，你可以<span style='color:#bd7ce0'>弃置</span>一张牌并摸两张牌，然后可以秘密切换为“假身”<span style='opacity:0.65'>（是否切换，其他角色无从知晓）</span>；<br>②你的回合开始时，你恢复真身，<span style='color:#eb7a33'>体力</span>与<span style='color:#16b8b8'>护甲</span>变回切换为假身时的数值；若假身期间未受到<span style='color:#e74c3c'>伤害</span>，你失去1点<span style='color:#eb7a33'>体力</span>；<br>③你以假身进入濒死状态时，此次濒死不可被救治，你改为恢复真身，对<span style='color:#e74c3c'>伤害</span>来源造成1点<span style='color:#7ac5e8'>冰属性<span style='color:#e74c3c'>伤害</span></span>，若你未持有惊吓魔盒则获得一个，然后失去〖幻像〗。"],
    "csh_jinghua": ["镜花", "一名角色的出牌阶段开始时，你可以将一张手牌当幻术牌背面朝上置于你的武将牌上。<br>当一名与你不同阵营的角色使用一张与之颜色相同的锦囊牌时，你展示并移去此牌，取消锦囊的效果并摸一张牌。<br>准备阶段，你移去武将牌上的幻术牌。此时若你有<span style='color:#16b8b8'>护甲</span>，则摸一张牌，若没有<span style='color:#16b8b8'>护甲</span>，则获得1点<span style='color:#16b8b8'>护甲</span>。"],
    "csh_xionghuo": ["凶镬", "锁定技，回合开始时，你获得1个“暴戾”标记（最多持有1枚）。出牌阶段，你可以交给一名其他角色一个“暴戾”标记。有“暴戾”标记的角色受到<span style='color:#e74c3c'>伤害</span>时，此<span style='color:#e74c3c'>伤害</span>+1。有“暴戾”标记的其他角色的出牌阶段开始时，其移去“暴戾”标记并随机执行一项：<br>1.<span style='color:#34d17b'>回复</span>1点<span style='color:#eb7a33'>体力</span>，受到1点<font color=#e8614c>火焰<span style='color:#e74c3c'>伤害</span></font>和1点<font color=#6ea8dc>雷电<span style='color:#e74c3c'>伤害</span></font>且本回合不能对你使用【杀】；<br>2.失去1点<span style='color:#eb7a33'>体力</span>且本回合手牌上限-2；<br>3.你随机获得其两张牌。"],
    "csh_juguan": ["谮构", "出牌阶段限一次，你可将一张手牌当【杀】或【决斗】使用。若受到此牌<span style='color:#e74c3c'>伤害</span>的角色未在你的下回合开始前对你造成过<span style='color:#e74c3c'>伤害</span>，你的下个<span style='color:#3fa5e8'>摸牌</span>阶段摸牌数+8。"],
    "csh_wuwei": ["武威", "锁定技，当你使用牌指定其他角色为目标后，该角色随机<span style='color:#bd7ce0'>弃置</span>一张牌；当你以此法累计<span style='color:#bd7ce0'>弃置</span>2张牌后，你获得1点<span style='color:#16b8b8'>护甲</span>。"],
    "csh_ssx_pianzhu": ["偏助", "转换技，出牌阶段限一次。阳：你可以获得一名其他角色的一张手牌，然后视为使用一张基本牌。阴：你可以弃置一张手牌，获得场上的一张装备牌。"],
    "csh_xiantu": ["仙途", "修炼技。胎息境·凝聚六轮。①不因本技能摸牌时，每摸一张牌，再摸一张类型不同的牌并获得1点「炁」（至多6点）。②结束阶段，若「炁」为6点，你可以选择一种颜色并判定：相同则散尽「炁」进入练气；不同则失去3点「炁」并摸三张牌。进入更高境界后，效果随境界切换。"],
    "csh_yangzhi": ["羊纸", "出牌阶段限一次，你可以观看一名其他角色的手牌并选择其中一张牌，然后你获得其手牌中与其类别相同的所有牌（至多5张）。<br>若你以此法获得的牌不少于三张，你失去1点<span style='color:#eb7a33'>体力</span>。<br><span style='opacity:0.65'>（鬼眼·血偿后：移除以上限制）</span>"],
    "csh_jiagiang": ["架枪", "出牌阶段限一次。当你使用【杀】或黑色牌指定其他角色为目标后，你可令其中一名目标选择一项：<br>①交给你一张与此牌类型相同的牌；<br>②弃置两张与此牌类型不同的牌；<br>③此牌<span style=\"color:#ff8a7a\">不可被响应</span>，你本回合使用【杀】的次数<span style=\"color:#7dffa0\">+1</span>。"],
    "csh_chuanfa": ["冲坚", "出牌阶段限一次，你可以<span style='color:#bd7ce0'>弃置</span>一张锦囊牌，然后摸四张牌。"],
    "csh_xingyou": ["星佑", "锁定技。<br>①每回合限一次，当你响应其他角色的牌时，你摸一张牌，并获得一枚“星”。<br>②一轮游戏开始时，你摸等同于“星”数量两倍的牌，然后你失去所有“星”。"],
    "csh_yumiao": ["预瞄", "锁定技。一名角色的回合结束时，若你于此回合内未造成过<span style='color:#e74c3c'>伤害</span>，你获得一枚“预”标记；你的<span style='color:#3fa5e8'>摸牌</span>阶段开始前，你移去所有“预”标记，并于此阶段额外摸X张牌（X为移去的“预”标记数）。"],
    "csh_liangwang": ["凉奔", "锁定技。<br>①回合开始时，若你的装备区里没有【白银狮子】，你可以从场上获得一张【白银狮子】，然后你可以使用之。<br>②当你获得其他角色的牌后，你变更势力为与其相同。<br>③当你使用【杀】对与你势力相同的目标角色造成<span style='color:#e74c3c'>伤害</span>时，此伤害+1。然后你变更势力为神。<br>④你的【杀】无视距离。"],
    "csh_chaogong": ["嘲攻", "出牌阶段限一次，你可以选择一名攻击范围内包含你的其他角色，令其获得“嘲”状态：其使用牌只能以你为目标，且其<span style='color:#16b8b8'>坐骑栏</span>被废除。当其对你造成<span style='color:#e74c3c'>伤害</span>后，或其与你中任一名角色死亡时，此状态解除并恢复坐骑栏。"],
    "csh_daxiao": ["大笑", "出牌阶段限一次，你可以令一名没有“大笑”印记的其他角色判定：当其使用与此判定结果花色相同的牌后，或其使用X张牌后（X为判定结果的点数），其选择一项：<br>①减1点<span style='color:#c27a30'>体力上限</span>并<span style='color:#bd7ce0'>弃置</span>一张牌；<br>②翻面并<span style='color:#e74c3c'>随机封印</span>其一个技能直到其翻回正面。"],
    "csh_renjin": ["忍禁", "转换技。出牌阶段限一次，你可以发动当前状态对应的效果：<br>阳——<span style='color:#4876ff'>千鸟</span>：弃置一张牌，对攻击范围内一名其他角色造成1点<span style='color:#4876ff'>雷电伤害</span>；你每使用两次〖千鸟〗，获得一张<noname-poptip poptip = csh_qilin></noname-poptip>。<br>阴——<span style='color:#8b5cf6'>咒印</span>：摸X张牌，本回合手牌上限+X（X为场上势力数）。"],
    "csh_xiansha": ["仙杀", "结束阶段，你可以令一名角色将随机一张手牌置于牌堆顶，然后你视为使用一张<noname-poptip poptip = csh_xiandaoshazhao></noname-poptip>；若此牌未造成<span style='color:#e74c3c'>伤害</span>，你失去1点<span style='color:#eb7a33'>体力</span>，增加1点<span style='color:#c27a30'>体力上限</span>。"],
    "cshex_yaoji": ["邀击", "每轮限两次。一名其他角色使用牌结算结束后，你可以展示其一名相邻角色的手牌，然后你可以使用其中一张。若展示的是你的手牌，你摸两张牌，然后可以使用一张手牌。"],
    "cshex_juedao": ["绝道", "当你于回合外使用一张牌后，你可以选择一项：1.移动场上的一张牌；2.弃置一名其他角色的一张手牌。"],
    "csh_wanshi": ["万石", "锁定技。①若你的武器栏为空，你视为装备着<noname-poptip poptip = qilin></noname-poptip>；②若你的防具栏为空，你视为装备着<noname-poptip poptip = tengjia></noname-poptip>。"],
    "csh_lieqiong": ["裂穹", "当你对一名其他角色造成伤害后，你可以击伤其一个部位：\"${get.poptip({\n                id: \"csh_lieqiong_pos_hand\",\n                name: \"力烽\",\n                type: \"character\",\n                info: \"令其随机弃置一半手牌（向上取整）。\",\n            })}\"、\"${get.poptip({\n                id: \"csh_lieqiong_pos_leg\",\n                name: \"地机\",\n                type: \"character\",\n                info: \"令其下一次受到的伤害+1直到其下个回合结束。\",\n            })}\"、\"${get.poptip({\n                id: \"csh_lieqiong_pos_chest\",\n                name: \"中枢\",\n                type: \"character\",\n                info: \"令其使用的下一张牌无效直到其回合结束。\",\n            })}\"、\"${get.poptip({\n                id: \"csh_lieqiong_pos_abdomen\",\n                name: \"气海\",\n                type: \"character\",\n                info: \"令其不能使用或打出红桃牌直到其下个回合结束。\",\n            })}\"；若你于此回合内已击伤过该角色，则出现\"${get.poptip({\n                id: \"csh_lieqiong_pos_head\",\n                name: \"天冲\",\n                type: \"character\",\n                info: \"令其失去所有体力，若其因此死亡，你增加1点体力上限。\",\n            })}\"选项。"],
    "csh_huangyuan": ["煌元", "出牌阶段限一次，你可以<span style='color:#bd7ce0'>弃置</span>一张基本牌和一张锦囊牌，获得一张<noname-poptip poptip = csh_dan></noname-poptip>。"],
    "csh_yetian": ["谒天", "锁定技，你使用【杀】对一名角色造成伤害时，若：1.你的体力值小于等于其，此伤害+1；2.你的手牌数小于等于其，你于此【杀】结算结束后弃置其一张牌；<noname-poptip poptip = rule_chengshi></noname-poptip>：你回复1点体力，获得其弃置的牌。"],
    "csh_xiantu_mod": ["", ""],
    "csh_jiagiang_sha": ["架枪", "本回合使用【杀】的次数+1。"],
    "csh_yinkui": ["银盔", "回合开始时，若你的装备区里没有【白银狮子】，你可以从场上获得一张【白银狮子】，然后你可以使用之。"],
    "csh_qianniao": ["千鸟", ""],
    "csh_zhouyin": ["咒印", ""],
};
const CARD_TRANSLATE = {
    "csh_xiandaoshazhao": ["", ""],
    "csh_dan": ["丹", "①出牌阶段，对你使用：你增加1点<span style='color:#c27a30'>体力上限</span>并<span style='color:#34d17b'>回复</span>1点<span style='color:#eb7a33'>体力</span>。<br>②出牌阶段，你可将此牌交给一名其他角色，然后你摸一张牌。<br>③当一名角色濒死时，可对该角色使用：其增加1点<span style='color:#c27a30'>体力上限</span>并<span style='color:#34d17b'>回复</span>1点<span style='color:#eb7a33'>体力</span>。<br>④对一名已阵亡的其他角色使用：令其复活（<span style='color:#c27a30'>体力上限</span>-1且至少为1，<span style='color:#eb7a33'>体力</span>为1）。"],
};

/** 池子系依赖的辅助函数：原扩展没装时补一个等价/空实现 */
function ensureHelpers(lib, game, ui, get, logger) {
  const noop = () => {};
  // 音频播放扩展体（原实现就是 try { game.playAudio(path) } catch {}）
  if (typeof lib.cshPlayExt !== "function") {
    lib.cshPlayExt = function (p) {
      if (!p || !game || typeof game.playAudio !== "function") return;
      try { game.playAudio(p); } catch (e) {}
    };
  }
  // 卸标记
  if (typeof lib.cshUnmark !== "function") {
    lib.cshUnmark = function (player, skill) {
      if (!player || !skill || typeof player.unmarkSkill !== "function") return;
      try { player.unmarkSkill(skill); } catch (e) {}
    };
  }
  // 纯表现类（立绘 / 光环 / 受击特效 / 皮肤）缺失时静默降级
  for (const k of ["cshMcShenAura", "cshShoushaFx", "cshPlaySkin", "cshPlaySkinFade", "cshSyncStorage", "cshPopup", "cshMaixieEffect", "cshGuiyanFx", "cshZhaLiFx"]) {
    if (typeof lib[k] !== "function" && typeof lib[k] !== "object") lib[k] = noop;
  }
  // boss 模式守卫：本扩展不跑 boss 模式，恒 false（与原扩展非 boss 模式行为一致）
  if (typeof globalThis.cshIsBossSidePlayer !== "function") {
    globalThis.cshIsBossSidePlayer = () => false;
  }
}

/** 以 lib.skill 是否已有为准，缺什么补什么 */
export function installPoolExt({ lib, game, ui, get, _status, logger }) {
  if (!lib || !lib.skill) return 0;
  try {
    ensureHelpers(lib, game, ui, get, logger);
  } catch (e) {
    logger && logger.warn("池子系 helper 兜底失败", e);
  }
  let n = 0;
  for (const [id, def] of Object.entries(SKILLS)) {
    if (!lib.skill[id]) {
      lib.skill[id] = def;
      n++;
    }
  }
  if (lib.translate) {
    for (const [id, [name, info]] of Object.entries(TRANSLATE)) {
      if (!lib.translate[id]) lib.translate[id] = name;
      if (info && !lib.translate[id + "_info"]) lib.translate[id + "_info"] = info;
    }
    for (const [id, [name, info]] of Object.entries(CARD_TRANSLATE)) {
      if (!lib.translate[id]) lib.translate[id] = name;
      if (info && !lib.translate[id + "_info"]) lib.translate[id + "_info"] = info;
    }
  }
  if (lib.card) {
    for (const [id, def] of Object.entries(CARDS)) {
      if (!lib.card[id]) {
        lib.card[id] = def;
        n++;
      }
    }
  }
  return n;
}

export const POOL_EXT_SKILL_IDS = Object.keys(SKILLS);
export const POOL_EXT_CARD_IDS = Object.keys(CARDS);
