import type { IPrimeVaultTraderOffer } from "../types/worldStateTypes.ts";
import gameToBuildVersionInt from "./gameToBuildVersionInt.ts";

const varzia: IVarzia = {
    evergreen: [
        { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Rifle/BratonPrime", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeBurston/PrimeBurston", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/DualDagger/FangPrimeDagger", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeLex/PrimeLex", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeTwitchScarf", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/TwitchPrimeScarf", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/TwitchPrimeMeleeDangle", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Liset/LisetSkinTwitchPrime", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/TwitchPrimeSigil", PrimePrice: 1 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNecraloidBundle", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Clan/TwitchNecraloidBadgeItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/InfMembraneCape", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/AmazonOniSyandana", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Types/Game/ShipScenes/PrimeLisetFiligreeScene", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Types/Game/ShipScenes/CorpusShipScene", RegularPrice: 7 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVayasPrimeAccessories", PrimePrice: 2 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAviaPrimeArmorSet", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeAviaSyandana", PrimePrice: 2 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/LasBackpackMedkitSyandana", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/TwitchEphemera", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Loki/LokiTwitchSkin", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Types/StoreItems/AvatarImages/AvatarImageLokiActionTwitch", RegularPrice: 5 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVervArmorSet", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/LisetSkinTwitch", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/TwitchPromo2021Sigil", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Clan/TwitchPromo2021BadgeItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Weapons/Redeemer/RedeemerTwitchSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/Twitch2021AfurisSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/TwitchRubicoSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/TwitchPentaSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/Twitch2021Syandana", RegularPrice: 10 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVervSentrexSentAccessories", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Kubrows/Armor/Twitch2021IfritKubrowArmor", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Catbrows/Armor/Twitch2021MyrdinCatbrowArmor", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/LisetPropCleaningDroneTwitch", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Types/Game/QuartersWallpapers/TwitchPrimeWallpaper", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/FlameScarfRefresh", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/FireMeleeDangleRefresh", RegularPrice: 6 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/PrimeColorPackA", PrimePrice: 1 },
        {
            ItemType: "/Lotus/StoreItems/Types/StoreItems/SuitCustomizations/ColourPickerPrimeDayItemA",
            RegularPrice: 5
        },
        { ItemType: "/Lotus/StoreItems/Types/StoreItems/SuitCustomizations/ColourPickerTwitchItemC", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/TigrisTwitchSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/TwitchAnkyros", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/TwitchProminenceSigil", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/ExcaliburTwitchSkin", RegularPrice: 12 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Volt/VoltTwitchSkin", RegularPrice: 12 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/TnLargeCapeTwitch", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Bard/BardTwitchSkin", PrimePrice: 1 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIridosArmorSet", RegularPrice: 10 },
        {
            ItemType:
                "/Lotus/StoreItems/Characters/Tenno/Accessory/Scarves/U17IntermScarf/IridosUdyatSkin/UdyatPrimeGamingSyandana",
            RegularPrice: 10
        },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/PyranaTwitchSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/OgrisTwitchSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Weapons/Tonfa/KronenTwitchSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Promo/Twitch/AkjagaraIridosSkin", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Liset/LisetInsectSkinIridos", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Necramech/TefilahIridosSkin", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/LisetPropShawzinTwitch", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Types/StoreItems/AvatarImages/AvatarImageOctaviaActionTwitch", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/OvergrowthEphemera", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/ResourceDecoItemCetusWispTwitch", RegularPrice: 7 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/GaussPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/GaraPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/GrendelPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/HildrynPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/HydroidPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/KhoraPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/NekrosPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/NidusPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/OberonPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/OctaviaPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/RevenantPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/VaubanPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/ProteaPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/WispPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Types/Items/MiscItems/PrimeBucks", RegularPrice: 1 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVoidTraceBundle", RegularPrice: 1 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/OpulaEphemera", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Koumei/KoumeiWarfanSkin", RegularPrice: 10 },
        { ItemType: "/Lotus/StoreItems/Types/StoreItems/AvatarImages/AvatarImageSwitch2Glyph", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/Switch2Sigil", RegularPrice: 5 },
        { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/TC2025OrokinScarf", PrimePrice: 1 },
        { ItemType: "/Lotus/StoreItems/Types/Items/SongItems/YareliPrimeSongItem", RegularPrice: 5 },
        { ItemType: "/Lotus/Types/StoreItems/Packages/OpulaArmourBundle", RegularPrice: 10 }
    ],
    primeSinglePacks: {
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSevagothPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Wraith/SevagothPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeEpitaph/PrimeEpitaphSidearmWeapon",
                    PrimePrice: 2
                },
                {
                    ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/NautilusPrimeSentinelPowerSuit",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Crowns/PrimeSevagothHaloCrown", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNavicPrimeSentAccessories",
                    PrimePrice: 1
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/SevagothPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRevenantPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Revenant/RevenantPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimePhantasma/PhantasmaPrimeShotgun",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeTatsu/PrimeTatsuWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeRevenantCape", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVetalaPrimeArmorSet", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/RevenantPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVBaruukPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Pacifist/BaruukPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAfuris/PrimeAFurisWeapon", PrimePrice: 2 },
                {
                    ItemType:
                        "/Lotus/StoreItems/Weapons/Tenno/Melee/SwordsAndBoards/PrimeCobraAndCrane/PrimeCobraAndCraneWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeAkrabuSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/BaruukPrimeEphemera", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/BaruukPrimePattern", PrimePrice: 1 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/BaruukPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNekrosPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Necro/NekrosPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeTigris/PrimeTigris", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeGalatine/PrimeGalatine", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAcanthusPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/UruPrimeScarf", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/NekrosPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOberonPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Paladin/PaladinPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeSybaris/PrimeSybarisRifle", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeSilvaAegis/PrimeSilvaAegis", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/SurakaPrimeDangle", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeOberonCape", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/OberonPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVBansheePrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Banshee/BansheePrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeScarfF", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIctusPrimeSentAccessories",
                    PrimePrice: 1
                },
                {
                    ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/PrimeHeliosPowerSuit",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/AllNew1hSG/AllNew1hSG", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/BansheePrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMiragePrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Harlequin/MiragePrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeScarfG", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAtavistPrimeArmorSet", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeKogake/KogakePrimeKnuckles", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAkbolto/PrimeAkBoltoWeapon", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/MiragePrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNidusPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Infestation/InfestationPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Types/Game/ShipScenes/NidusPrimeScene", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/NidusPrimeSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Necramech/InfestedNecraMechSkin", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeStrun/PrimeStrunWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeMagnus/PrimeMagnusWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/InfestationPrimeShipMaggot", PrimePrice: 1 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/NidusPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSarynPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Saryn/SarynPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/StoreItems/Characters/Tenno/Accessory/Scarves/PrimeScarfD/Cloth/PrimeScarfDItem",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/PrimeAccessSigilSaryn", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeKatana/PrimeNikana", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/ThrowingWeapons/PrimeLiDagger/PrimeLiDagger",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/SarynPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEmberPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Ember/EmberPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTitanPrimeSet", PrimePrice: 1 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Glaives/PrimeGlaive/PrimeGlaiveWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeFlameScarf", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeSicarus/PrimeSicarusPistol", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/EmberPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRhinoPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Rhino/RhinoPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/NoruPrimeScarf", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVDistillingExtractorPrimeSet",
                    PrimePrice: 1
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeBoltor/PrimeBoltor", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Gauntlet/PrimeAnkyros/PrimeAnkyros", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/RhinoPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVInarosPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Sandman/InarosPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMittahkPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeInarosSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimePanthera/PrimePanthera", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeKaryst/PrimeKrisDagger", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/InarosPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAshPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Ninja/AshPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVUndaPrimeSentAccessories",
                    PrimePrice: 1
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/YamakoPrimeScarf", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/PrimeCarrierPowerSuit",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeVectis/PrimeVectisRifle", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/AshPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Mag/MagPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Shotgun/PrimeBoar", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/CronusSword/PrimeCronusLongSword", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTargisPrimeArmorSet", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVDistillingExtractorPrimeSet",
                    PrimePrice: 1
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/MagPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVFrostPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Frost/FrostPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTitanPrimeSet", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeScarf", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Scythe/ReaperWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Rifle/LatronPrime", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/FrostPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEquinoxPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/YinYang/EquinoxPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeCapeEquinox", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNarvarrPrimeArmorSet", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeStradavar/PrimeStradavarGun",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Staff/TipedoPrime/TipedoPrimeWeapon", PrimePrice: 2 }
            ],
            BobbleHeads: [
                "/Lotus/StoreItems/Types/Items/ShipDecos/EquinoxPrimeBobbleHead",
                "/Lotus/StoreItems/Types/Items/ShipDecos/EquinoxPrimeNightBobbleHead",
                "/Lotus/StoreItems/Types/Items/ShipDecos/EquinoxPrimeDayBobbleHead"
            ]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWukongPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/MonkeyKing/WukongPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeWukongSyandana", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWukongPrimeKubrowArmor",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/EphemeraPrimeA", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeZhuge/PrimeZhugeCrossbow", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeNinkondi/PrimeNikondi", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/WukongPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTitaniaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Fairy/TitaniaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/TitaniaPrimeSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Archwing/TitaniaPrimeArchwingSkin", PrimePrice: 1 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimePangolinSword/PrimePangolinSword",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeCorinth/PrimeCorinth", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/TitaniaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGaraPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Glass/GaraPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/EphemeraGaraPrime", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVCastellanPrimeKavatArmor",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeAstilla/AstillaPrimeWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeVolnus/VolnusPrimeWeapon", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/GaraPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMesaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Cowgirl/MesaPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOperatorPrimeAccessories",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Cowgirl/MesaPrimeAltHelmet", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/PrimeDangleF", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAkjagara/AkJagaraPrime", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Gunblade/RedeemerPrime/RedeemerPrimeWep",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/MesaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHydroidPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Pirate/HydroidPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSpritsailPrimeArmorSet",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/PrimeDangleEMeleeDangle", PrimePrice: 1 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeNamiSkyla/PrimeNamiSkyla",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeBallistica/PrimeBallistica", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/HydroidPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAtlasPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Brawler/AtlasPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeScarfAtlas", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOrcusPrimeSentAccessories",
                    PrimePrice: 1
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeTekko/PrimeTekko", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/PrimeDethCubePowerSuit",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/AtlasPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVaubanPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Trapper/TrapperPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeScarfV", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/CatenoPrimeMeleeDangle", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeFragor/PrimeFragor", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAkstiletto/PrimeAkstiletto", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/VaubanPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVoltPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Volt/VoltPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/KazeruPrimeMeleeDangle", PrimePrice: 1 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEdoPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Powersuits/Archwing/PrimeJetPack/PrimeJetPack", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/VoltPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLokiPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Loki/LokiPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/PrimeMeleeDangle", PrimePrice: 1 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSummusPrimeSentAccessories",
                    PrimePrice: 1
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Staff/PrimeBo/PrimeBoWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/PrimeWyrmPowerSuit", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/LokiPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNyxPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Jade/NyxPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTargisPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/ValaPrimeMeleeDangle", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Axe/PrimeScindo/PrimeScindoWeapon", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/ThrowingWeapons/PrimeThrowingStar/PrimeHikou",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/NyxPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLimboPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Magician/LimboPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeLimboCape", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/PrimeAccessSigilLimbo", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PRapier/DestrezaPrime", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimePyrana/PrimePyranaPistol", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/LimboPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTrinityPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Trinity/TrinityPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVKavasaPrimeKubrowArmor",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/MeleeDangles/ScrollingPrimeMeleeDangle", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeDualKamas/PrimeDualKamas", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/TrinityPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIvaraPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Ranger/IvaraPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/IvaraPrimeCape", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAnasaAyatanPrimeArmorSet",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeBaza/PrimeBazaGun", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAksomati/PrimeAksomati", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/IvaraPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVProteaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Odalisk/ProteaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeRhoptronSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/ProteaPrimeEphemera", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Odalisk/ProteaPrimeAltHelmet", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeVelox/PrimeVeloxPistol", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeOkina/PrimeOkina", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/ProteaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGarudaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Garuda/GarudaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/GarudaPrimeEphemera", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVKukriPrimeArmorSet", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeNagantaka/PrimeNagantakaWeapon",
                    PrimePrice: 2
                },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Archwing/Primary/PrimeCorvas/PrimeCorvasWeapon",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/GarudaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVKhoraPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Khora/KhoraPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Khora/KhoraPrimeAltHelmet", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/KhoraPrimeSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Items/Emotes/KhoraPrimeEmote", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeHystrix/PrimeHystrixWeapon", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeDualKeres/PrimeDualKeresWeapon",
                    PrimePrice: 2
                }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/KhoraPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVZephyrPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Tengu/ZephyrPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeTiberon/PrimeTiberonRifle", PrimePrice: 2 },
                {
                    ItemType:
                        "/Lotus/StoreItems/Weapons/Tenno/Melee/Tonfa/TonfaContestWinnerPrime/TonfaContestWinnerPrimeWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVCommodorePrimeSuit", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTiborPrimeKavatArmor", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/ZephyrPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVChromaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Dragon/ChromaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/RubicoPrime/RubicoPrimeWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeGram/PrimeGram", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeChromaCape", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVImugiPrimeArmorSet", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/ChromaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNovaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/AntiMatter/NovaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEdoPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Sigils/PrimeAccessSigilFive", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeVasto/PrimeVastoPistol", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeSoma/PrimeSomaRifle", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/NovaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNezhaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Nezha/NezhaPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRanshaPrimeArmorSet", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/EphemeraNezhaPrime", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Polearms/PrimeGuandao/PrimeGuandaoWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeZakti/PrimeZaktiPistol", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/NezhaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOctaviaPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Bard/OctaviaPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGlissandaPrimeArmorSet",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeOctaviaSyandana", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/LisetPropShawzinPrime", PrimePrice: 1 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeTenora/TenoraPrimeWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimePandero/PanderoPrimeWeapon", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/OctaviaPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHarrowPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Priest/HarrowPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeNaveScarf", PrimePrice: 2 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTemplarPrimeSuit", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeScourge/PrimeScourgeWeapon", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeKnell/PrimeKnellWeapon", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/HarrowPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVValkyrPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Berserker/ValkyrPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Bows/PrimeCernos/PrimeCernos", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/PrimeVenKa/PrimeVenkaClaws", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Liset/LisetSkinPrime", PrimePrice: 1 },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSaitaPrimeSuit", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/ValkyrPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWispPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Wisp/WispPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeFulmin/PrimeFulmin", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Warfan/PrimeGunsen/PrimeGunsenWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVClearvoyPrimeSuit", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeWispSyandana", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/WispPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHildrynPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/IronFrame/IronFramePrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Archwing/Primary/PrimeLarkspur/PrimeLarkspurWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Types/Sentinels/SentinelPowersuits/PrimeShadePowerSuit", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHeimtPrimeSentAccessories",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeSuratorSyandana", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/HildrynPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGaussPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Runner/GaussPrime", PrimePrice: 3 },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Runner/GaussPrimeAltHelmet", PrimePrice: 1 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/LongGuns/PrimeAcceltra/PrimeAcceltraWeapon",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeAkarius/PrimeAkariusWeapon", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVDopplinePrimeArmorSet",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeAltraScarf", PrimePrice: 2 },
                { ItemType: "/Lotus/StoreItems/Types/Items/ShipDecos/Plushies/GaussPrimePlush", PrimePrice: 1 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/GaussPrimeBobbleHead"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGrendelPrimeSinglePack": {
            Items: [
                { ItemType: "/Lotus/StoreItems/Powersuits/Devourer/GrendelPrime", PrimePrice: 3 },
                {
                    ItemType: "/Lotus/StoreItems/Weapons/Tenno/Melee/Swords/PrimeMasseter/PrimeMasseter",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Weapons/Tenno/Pistols/PrimeZylok/ZylokPrimePistol", PrimePrice: 2 },
                {
                    ItemType: "/Lotus/StoreItems/Upgrades/Skins/Effects/GrendelPrimeEphemera",
                    PrimePrice: 2
                },
                { ItemType: "/Lotus/StoreItems/Upgrades/Skins/Scarves/PrimeGrendelSyandana", PrimePrice: 2 }
            ],
            BobbleHeads: ["/Lotus/StoreItems/Types/Items/ShipDecos/GrendelPrimeBobbleHead"]
        }
    },
    primeDualPacks: {
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSevagothHydroidPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSevagothPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHydroidPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionSevagothHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionSevagothHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionSevagothHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionSevagothHydroidVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionSevagothHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionSevagothHydroidVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["44.1.4.1"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRevenantBaruukPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRevenantPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVBaruukPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionRevenantBaruukVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionRevenantBaruukVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionRevenantBaruukVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionRevenantBaruukVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionRevenantBaruukVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionRevenantBaruukVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["38.6.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNekrosOberonPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNekrosPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOberonPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionOberonNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionOberonNekrosVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionOberonNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionOberonNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionOberonNekrosVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionOberonNekrosVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVBansheeMiragePrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVBansheePrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMiragePrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionBansheeMirageVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionBansheeMirageVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionBansheeMirageVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionBansheeMirageVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionBansheeMirageVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionBansheeMirageVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNidusSarynPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNidusPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSarynPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionNidusSarynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionNidusSarynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionNidusSarynVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionNidusSarynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionNidusSarynVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionNidusSarynVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["38.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEmberRhinoPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEmberPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRhinoPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionEmberRhinoVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionEmberRhinosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionEmberRhinosVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionEmberRhinoVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionEmberRhinoVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["36.0.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVInarosAshPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVInarosPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAshPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionInarosAshVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionInarosAshVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionInarosAshVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionInarosAshVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionInarosAshVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionInarosAshVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVFrostMagPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVFrostPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionFrostMagVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionFrostMagVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionFrostMagVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionFrostMagVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionFrostMagVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.6.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEquinoxWukongPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEquinoxPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWukongPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionWukongEquinoxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionWukongEquinoxVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionWukongEquinoxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionWukongEquinoxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionWukongEquinoxVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionWukongEquinoxVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTitaniaGaraPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTitaniaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGaraPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionTitaniaGaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionTitaniaGaraVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionTitaniaGaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionTitaniaGaraVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionTitaniaGaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionTitaniaGaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionTitaniaGaraVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["35.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMesaHydroidPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMesaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHydroidPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionMesaHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionMesaHydroidVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionMesaHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionMesaHydroidVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionMesaHydroidVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionMesaHydroidVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAtlasVaubanPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAtlasPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVaubanPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionAtlasVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionAtlasVaubanVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionAtlasVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionAtlasVaubanVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionAtlasVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionAtlasVaubanVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionAtlasVaubanVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVoltLokiPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVoltPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLokiPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionLokiVoltVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionLokiVoltVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionLokiVoltVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionLokiVoltVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRhinoNyxPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRhinoPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNyxPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionRhinoNyxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionRhinoNyxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionRhinoNyxVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionRhinoNyxVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLimboTrinityPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLimboPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTrinityPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionLimboTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionLimboTrinityVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionLimboTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionLimboTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionLimboTrinityVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIvaraOberonPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIvaraPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOberonPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionIvaraOberonVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionIvaraOberonVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionIvaraOberonVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionIvaraOberonVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionIvaraOberonVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionIvaraOberonVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGarudaKhoraPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGarudaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVKhoraPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionGarudaKhoraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionGarudaKhoraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionGarudaKhoraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionGarudaKhoraVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionGarudaKhoraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionGarudaKhoraVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["37.0.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVZephyrChromaPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVZephyrPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVChromaPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionChromaZephyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionChromaZephyrVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionChromaZephyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionChromaZephyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionChromaZephyrVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionChromaZephyrVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["35.1.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNovaTrinityPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNovaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVTrinityPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionNovaTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionNovaTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionNovaTrinityVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionNovaTrinityVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNezhaOctaviaPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNezhaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVOctaviaPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionNezhaOctaviaVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionNezhaOctaviaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionNezhaOctaviaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionNezhaOctaviaVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionNezhaOctaviaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionNezhaOctaviaVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["35.1.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMesaLimboPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMesaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLimboPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionMesaLimboVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionMesaLimboVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionMesaLimboVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionMesaLimboVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionMesaLimboVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionMesaLimboVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHarrowNekrosPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHarrowPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNekrosPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionHarrowNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionHarrowNekrosVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionHarrowNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionHarrowNekrosVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionHarrowNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionHarrowNekrosVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionHarrowNekrosVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["36.0.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVValkyrSarynPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVValkyrPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVSarynPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionSarynValkyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionSarynValkyrVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionSarynValkyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionSarynValkyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionSarynValkyrVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionSarynValkyrVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagRhinoPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVRhinoPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionYBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionYBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionYBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionYBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["33.5.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEmberFrostPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVEmberPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVFrostPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionQBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionQBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionQBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionQBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAshVaubanPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVAshPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVVaubanPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionAshVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionAshVaubanVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionAshVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionAshVaubanVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionAshVaubanVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagNovaPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVMagPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVNovaPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionMagNovaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionMagNovaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionMagNovaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionMagNovaVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionMagNovaVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["31.0.0"] // Should be 30.9.4
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWispHildrynPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVWispPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVHildrynPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionWispHildrynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionWispHildrynVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionWispHildrynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionWispHildrynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionWispHildrynVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionWispHildrynVaultBBronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["40.0.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGaussGrendelPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGaussPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVGrendelPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionGaussGrendelVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionGaussGrendelVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionGaussGrendelVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionGaussGrendelVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionGaussGrendelVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionGaussGrendelVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["42.0.0"]
        },
        "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVProteaIvaraPrimeDualPack": {
            SinglePacks: [
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVProteaPrimeSinglePack",
                "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVIvaraPrimeSinglePack"
            ],
            Relics: [
                "/Lotus/StoreItems/Types/Game/Projections/T1VoidProjectionProteaIvaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionProteaIvaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T2VoidProjectionProteaIvaraVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionProteaIvaraVaultABronze",
                "/Lotus/StoreItems/Types/Game/Projections/T3VoidProjectionProteaIvaraVaultBBronze",
                "/Lotus/StoreItems/Types/Game/Projections/T4VoidProjectionProteaIvaraVaultABronze"
            ],
            minBuildVersionInt: gameToBuildVersionInt["44.0.0"]
        }
    },
    // One-off extras Varzia sold alongside a rotation; only offered when she is fully stocked.
    limitedTimeOffers: [
        { ItemType: "/Lotus/StoreItems/Types/Ship/AdvancedResourceDrone", PrimePrice: 1 }, // Feb 2025
        { ItemType: "/Lotus/Types/StoreItems/Packages/MegaPrimeVault/MPVLarkspurGravimag", PrimePrice: 2 } // Nov 2025
    ],
    vanguardVaultRelics: [
        { ItemType: "/Lotus/StoreItems/Types/Game/Projections/T4VanguardVaultABronze", RegularPrice: 1, Limit: 100 },
        { ItemType: "/Lotus/StoreItems/Types/Game/Projections/T4VanguardVaultBBronze", RegularPrice: 1, Limit: 100 },
        { ItemType: "/Lotus/StoreItems/Types/Game/Projections/T4VanguardVaultCBronze", RegularPrice: 1, Limit: 100 },
        { ItemType: "/Lotus/StoreItems/Types/Game/Projections/T4VanguardVaultDBronze", RegularPrice: 1, Limit: 100 }
    ]
};

interface IVarzia {
    evergreen: IPrimeVaultTraderOffer[];
    primeSinglePacks: Record<
        string,
        {
            Items: IPrimeVaultTraderOffer[];
            BobbleHeads: string[];
        }
    >;
    primeDualPacks: Record<
        string,
        {
            SinglePacks: string[];
            Relics: string[];
            minBuildVersionInt: number;
        }
    >;
    limitedTimeOffers: IPrimeVaultTraderOffer[];
    vanguardVaultRelics: IPrimeVaultTraderOffer[];
}

export default varzia;
