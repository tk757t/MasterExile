# Code signing policy / Politique de signature

> **Pas encore en vigueur : aucun fichier n'est signé à ce jour.**
> **Not in force yet: no file is signed to date.**
>
> Aucune candidature n'a été envoyée à SignPath. Le texte ci-dessous s'appliquera seulement si le projet est accepté.
> No application has been sent to SignPath. The text below will apply only if the project is accepted.

## English

Free code signing provided by [SignPath.io](https://signpath.io), certificate by [SignPath Foundation](https://signpath.org).

**Roles**

- Authors: [`tk757t`](https://github.com/tk757t)
- Reviewers: [`tk757t`](https://github.com/tk757t)
- Approvers: [`tk757t`](https://github.com/tk757t)

Part of the code is written with an AI assistant (Claude), as shown in the commit history. The assistant holds no role and cannot approve a signature.

**Rules**

- Only files built from [this repository](https://github.com/tk757t/MasterExile) by GitHub Actions are signed.
- Each signed release is approved by hand.
- SHA-256 checksums are published with each release.

**Privacy**

This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it.

One case to know about: if Microsoft WebView2 is missing, the installer downloads it from Microsoft, without a separate request. Microsoft then sees that connection, including the IP address. The portable version does not download it. WebView2 is a Microsoft component with its own privacy rules. Details: [README, « Vie privée »](../README.md#vie-privée) (in French).

## Français

Signature de code gratuite fournie par [SignPath.io](https://signpath.io), certificat de [SignPath Foundation](https://signpath.org).

**Rôles**

- Auteurs : [`tk757t`](https://github.com/tk757t)
- Relecteurs : [`tk757t`](https://github.com/tk757t)
- Approbateurs : [`tk757t`](https://github.com/tk757t)

Une partie du code est écrite avec un assistant d'IA (Claude), comme le montre l'historique des commits. L'assistant n'a aucun rôle et ne peut pas approuver une signature.

**Règles**

- Seuls les fichiers construits depuis [ce dépôt](https://github.com/tk757t/MasterExile) par GitHub Actions sont signés.
- Chaque version signée est approuvée à la main.
- Les sommes SHA-256 sont publiées avec chaque version.

**Vie privée**

Ce programme ne transmet aucune information à d'autres systèmes en réseau, sauf demande expresse de l'utilisateur ou de la personne qui l'installe ou l'utilise.

Un cas à connaître : si Microsoft WebView2 manque, l'installateur le télécharge chez Microsoft, sans demande séparée. Microsoft voit alors cette connexion, dont l'adresse IP. La version portable ne le télécharge pas. WebView2 est un composant de Microsoft, qui a ses propres règles de confidentialité. Détails : [README, « Vie privée »](../README.md#vie-privée).

---

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
