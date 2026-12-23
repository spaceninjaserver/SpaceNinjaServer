import type { IGoal } from "../types/worldStateTypes.ts";
import gameToBuildVersionInt from "./gameToBuildVersionInt.ts";

type TAnniversaryGoal = Required<Pick<IGoal, "Node" | "MissionKeyName" | "Tag" | "Reward">>;

const week1: TAnniversaryGoal[] = [
    {
        Node: "EventNode28",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2019E",
        Tag: "Anniversary2019TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Excalibur/ExcaliburDexSkin"] }
    },
    {
        Node: "EventNode26",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2020F",
        Tag: "Anniversary2020TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Types/Items/ShipDecos/ExcaliburDexBobbleHead"] }
    },
    {
        Node: "EventNode19",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2024ChallengeModeA",
        Tag: "Anniversary2024TacAlertCMA",
        Reward: { items: ["/Lotus/StoreItems/Types/Items/MiscItems/WeaponUtilityUnlocker"] }
    }
];

const week3: TAnniversaryGoal[] = [
    {
        Node: "EventNode18",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2022J",
        Tag: "Anniversary2022TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Rhino/RhinoDexSkin"] }
    },
    {
        Node: "EventNode38",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025D",
        Tag: "Anniversary2020TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Types/Items/ShipDecos/RhinoDexBobbleHead"] }
    },
    {
        Node: "EventNode27",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025ChallengeModeA",
        Tag: "Anniversary2024TacAlertCMA",
        Reward: { items: ["/Lotus/StoreItems/Types/Items/MiscItems/OrokinCatalyst"] }
    }
];

const week4: TAnniversaryGoal[] = [
    {
        Node: "EventNode2",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2020G",
        Tag: "Anniversary2020TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Liset/DexLisetSkin"] }
    },
    {
        Node: "EventNode17",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2017B",
        Tag: "Anniversary2018TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/DexTheSecond/DexTheSecond"] }
    }
];

const week6: TAnniversaryGoal[] = [
    {
        Node: "EventNode17",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025A",
        Tag: "Anniversary2025TacAlert",
        Reward: {
            items: ["/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/KatanaAndWakizashi/Dex2023Nikana/Dex2023Nikana"]
        }
    },
    {
        Node: "EventNode27",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2018D",
        Tag: "Anniversary2018TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Scarves/DexScarf"] }
    }
];

const week7: TAnniversaryGoal[] = [
    {
        Node: "EventNode38",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025C",
        Tag: "Anniversary2018TacAlert",
        Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Wisp/DexWispSkin"] }
    },
    {
        Node: "EventNode12",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2024L",
        Tag: "Anniversary2024TacAlert",
        Reward: { items: ["/Lotus/Types/StoreItems/Packages/OperatorDrifterDexBundle"] }
    },
    {
        Node: "EventNode26",
        MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2024ChallengeModeB",
        Tag: "Anniversary2024TacAlertCMB",
        Reward: { items: ["/Lotus/StoreItems/Types/Recipes/Components/UmbraFormaBlueprint"] }
    }
];

interface IAnniversaryEvent {
    minBuildVersion: number;
    oidPrefix: string;
    icon: string;
    weeks: TAnniversaryGoal[][];
}

export const anniversaryDefaultYear = 2026;

export const anniversaryEvents: Record<number, IAnniversaryEvent> = {
    2025: {
        minBuildVersion: gameToBuildVersionInt["38.5.0"],
        oidPrefix: "67c6d8e725b23feb",
        icon: "/Lotus/Interface/Icons/Player/GlyphLotus12Anniversary.png",
        weeks: [
            week1,
            [
                {
                    Node: "EventNode24",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2017C",
                    Tag: "Anniversary2018TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Weapons/Tenno/LongGuns/DexTheThird/DexTheThird"] }
                },
                {
                    Node: "EventNode18",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2020H",
                    Tag: "Anniversary2020TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Types/StoreItems/AvatarImages/ImageDexAnniversary"] }
                }
            ],
            week3,
            week4,
            [
                {
                    Node: "EventNode18",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2017A",
                    Tag: "Anniversary2018TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Weapons/Tenno/Pistols/DexFuris/DexFuris"] }
                },
                {
                    Node: "EventNode26",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2023K",
                    Tag: "Anniversary2025TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Types/StoreItems/AvatarImages/AvatarImageCommunityClemComic"] }
                },
                {
                    Node: "EventNode12",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025ChallengeModeB",
                    Tag: "Anniversary2025TacAlertCMB",
                    Reward: { items: ["/Lotus/StoreItems/Types/Items/MiscItems/WeaponPrimaryArcaneUnlocker"] }
                }
            ],
            week6,
            week7,
            [
                {
                    Node: "EventNode37",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2021I",
                    Tag: "Anniversary2021TacAlert",
                    Reward: {
                        items: [
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorAArmor",
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorCArmor",
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorLArmor"
                        ],
                        countedItems: [
                            { ItemType: "/Lotus/Types/Game/CatbrowPet/CatbrowGeneticSignature", ItemCount: 10 }
                        ]
                    }
                },
                {
                    Node: "EventNode9",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025B",
                    Tag: "Anniversary2025TacAlert",
                    Reward: {
                        items: ["/Lotus/StoreItems/Types/StoreItems/SuitCustomizations/ColourPickerAnniversaryEleven"]
                    }
                }
            ]
        ]
    },
    2026: {
        minBuildVersion: gameToBuildVersionInt["41.1.0"],
        oidPrefix: "69b1ed40482d5eb1",
        icon: "/Lotus/Interface/Icons/Player/GlyphLotus13Anniversary.png",
        weeks: [
            week1,
            [
                {
                    Node: "EventNode24",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2017C",
                    Tag: "Anniversary2018TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Weapons/Tenno/LongGuns/DexTheThird/DexTheThird"] }
                },
                {
                    Node: "EventNode17",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2020H",
                    Tag: "Anniversary2020TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Types/StoreItems/AvatarImages/ImageDexAnniversary"] }
                }
            ],
            week3,
            week4,
            [
                {
                    Node: "EventNode37",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2021I",
                    Tag: "Anniversary2021TacAlert",
                    Reward: {
                        items: [
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorAArmor",
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorCArmor",
                            "/Lotus/StoreItems/Upgrades/Skins/Armor/Dex2020Armor/Dex2020ArmorLArmor"
                        ],
                        countedItems: [
                            { ItemType: "/Lotus/Types/Game/CatbrowPet/CatbrowGeneticSignature", ItemCount: 10 }
                        ]
                    }
                },
                {
                    Node: "EventNode26",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2023K",
                    Tag: "Anniversary2025TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Upgrades/Skins/Effects/DexEphemera"] }
                },
                {
                    Node: "EventNode12",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025ChallengeModeB",
                    Tag: "Anniversary2025TacAlertCMB",
                    Reward: { items: ["/Lotus/StoreItems/Types/Items/MiscItems/WeaponPrimaryArcaneUnlocker"] }
                }
            ],
            week6,
            week7,
            [
                {
                    Node: "EventNode18",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2017A",
                    Tag: "Anniversary2018TacAlert",
                    Reward: { items: ["/Lotus/StoreItems/Weapons/Tenno/Pistols/DexFuris/DexFuris"] }
                },
                {
                    Node: "EventNode9",
                    MissionKeyName: "/Lotus/Types/Keys/TacAlertKeyAnniversary2025B",
                    Tag: "Anniversary2025TacAlert",
                    Reward: {
                        items: ["/Lotus/StoreItems/Types/StoreItems/SuitCustomizations/ColourPickerAnniversaryEleven"]
                    }
                }
            ]
        ]
    }
};
