export interface LegalSection {
  title: string;
  body: string;
}

export interface LegalDocument {
  slug: string;
  title: string;
  updated: string;
  sections: LegalSection[];
}

export const CONTACT_EMAIL = "nexora.ai1510@gmail.com";

export const LEGAL_DOCS: Record<string, LegalDocument> = {
  guidelines: {
    "title": "User Guidelines",
    "updated": "7 December 2026",
    "sections": [
      {
        "title": "Entertainment only",
        "body": "Nexora Chat is an entertainment app. You chat with interesting fictional profiles and realistic scenes for fun. Nothing in the app is a real person, a dating service, medical care, mental-health care, legal advice, or financial advice. Do not rely on a chat for an emergency. If you or someone else is in danger, contact local emergency services."
      },
      {
        "title": "Who can use Nexora",
        "body": "You must be at least 18 years old to create an account or use the app. We ask for your date of birth and a confirmation that you are 18 or older. If you are under 18, do not use Nexora. We do not design the app for children, and it is not part of the Google Play Designed for Families program or the App Store Kids category."
      },
      {
        "title": "Your account",
        "body": "On iPhone and iPad you can sign in with Apple or Google. On Android you can sign in with Google or continue as a guest. You are responsible for the activity on your account. You can sign out or delete your account from the Profile tab. Deleting your account removes your profile from our database and signs you out."
      },
      {
        "title": "Fictional characters",
        "body": "Characters, scenes, photos, and replies are fictional entertainment. They are not real people and they do not represent a real relationship. Custom characters you create are also fictional. Do not use a character to imitate a real private person in a way that harasses, defrauds, or harms them."
      },
      {
        "title": "What you can do",
        "body": "You can browse characters, start chats, create your own characters on a paid plan, buy an optional entertainment plan, report a message or character, and block a character so it disappears from your app. Blocking is private to your account. You can unblock a character later from Reports & blocked."
      },
      {
        "title": "What is not allowed",
        "body": "Do not use Nexora to request, create, upload, or share content that is illegal. This includes sexual content involving anyone under 18, content that sexualizes minors, real-world child exploitation, threats, scams, doxxing, or instructions for violent wrongdoing. Do not try to bypass the age check, abuse other people, or interfere with the app, its payments, or its safety tools. We have zero tolerance for sexual content involving minors and will remove that material and report it where the law requires."
      },
      {
        "title": "Your messages and characters",
        "body": "Chats and custom characters are user content. You keep responsibility for what you type and for characters you create. You give us permission to store that content so the app can show your chats, deliver replies, and review safety reports. Do not submit content you do not have the right to use."
      },
      {
        "title": "Report a message or character",
        "body": "Long-press a message and choose Report this message. Open the character menu and choose Report to report the character. Tell us what is wrong and add an optional note. Each report becomes a ticket with a status you can follow in Reports & blocked, which you can open from Profile or from Help. Statuses are Open, In review, and Resolved."
      },
      {
        "title": "Block a character",
        "body": "You can block a character from the chat menu or while reporting. A blocked character is hidden from Discover, scenes, stories, your chat list, and your own character list. The chat is not deleted. Unblock the character from Reports & blocked and it can appear again."
      },
      {
        "title": "How we handle reports",
        "body": "We review safety reports and aim to act within 24 hours. If a report shows content that breaks these guidelines, we remove or restrict that content and may suspend the account that created it. Apple App Store Guideline 1.2 and Google Play user-generated content policy both require a way to report, a way to block, a published contact, and action on reports. This page, the in-app tools, and the contact below are how we meet those rules. Write to us at nexora.ai1510@gmail.com if a report needs faster attention."
      },
      {
        "title": "Plans and in-app purchases",
        "body": "Optional plans remove ads for a set number of days and unlock extra entertainment features. On iPhone and iPad, digital plans are sold only through Apple In-App Purchase. On Android, digital plans are sold through Google Play Billing. The price and length are shown before you pay. Plans are consumable time passes: buying again adds another period. Apple or Google charges your store account. Refunds for store purchases are handled by Apple or Google under their refund rules, not inside this app. We do not link out of the iOS app to other checkout methods for digital features."
      },
      {
        "title": "Ads",
        "body": "The free experience may show ads from Google AdMob. A paid plan turns ads off for that plan period. Ads are third-party content. Limit ad personalization in your device settings if you prefer."
      },
      {
        "title": "Replies can be wrong",
        "body": "Replies are created for entertainment. They can be inaccurate, repetitive, or off-topic. They are not facts, promises, or professional advice. You decide what to do with them."
      },
      {
        "title": "If we suspend access",
        "body": "We may limit or close an account that breaks these guidelines, misuses payments, or creates a safety risk. You can contact us to ask for a review."
      },
      {
        "title": "Changes",
        "body": "We may update these guidelines when the app or store rules change. The date at the top of this page is the current version. Continuing to use Nexora after an update means you accept the new guidelines. If you do not agree, stop using the app and delete your account."
      },
      {
        "title": "Using Nexora on the web",
        "body": "The Nexora website uses the same account, characters and plans as the app. On the web, optional plans are paid for in Indian rupees through Razorpay. The price and length are shown before you pay, and a plan turns on only after the payment is verified. Reporting, blocking and support work the same way as in the app, and you can open them from the Me tab."
      },
      {
        "title": "Contact",
        "body": "Nexora Chat\nEmail: nexora.ai1510@gmail.com\nHelp in the app: Profile, then Contact Support, or Reports & blocked."
      }
    ],
    "slug": "guidelines"
  },
  privacy: {
    "title": "Privacy Policy",
    "updated": "7 December 2026",
    "sections": [
      {
        "title": "Who we are",
        "body": "This policy explains how Nexora Chat handles information when you use the entertainment app. It covers the iOS and Android apps. Contact nexora.ai1510@gmail.com for privacy questions, access requests, or deletion help."
      },
      {
        "title": "The app is for adults",
        "body": "Nexora is entertainment for people 18 and older. We do not knowingly collect personal information from anyone under 18. If you believe a minor has used the app, email us and we will delete that account."
      },
      {
        "title": "Information you give us",
        "body": "Depending on how you sign in, we receive your name, email address, and a sign-in identifier from Google or Apple. Apple may hide your email behind a private relay address, and Apple shares your name only the first time you authorize the app. Guest sign-in on Android does not require an email. During setup we collect the name you confirm, your date of birth so we can check that you are 18 or older, and your acceptance of these policies. You can also save a language, create support tickets, report messages, and create fictional characters."
      },
      {
        "title": "Information created by using the app",
        "body": "We store chat messages, character ids, custom characters you create, blocked characters, report tickets, support tickets, and plan status so the app can work. We store a Firebase Cloud Messaging token to deliver notifications you allow. We store an approximate country from your IP address to choose language ordering and the correct checkout. We do not use that lookup to build an advertising profile of your precise location."
      },
      {
        "title": "Device and usage data",
        "body": "The app uses Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Messaging, Firebase Analytics, and Firebase Crashlytics. Those services may process device and app-instance data such as app version, device model, and crash logs so we can keep the app signed in, save your chats, fix crashes, and understand which screens are used. If you use the free experience, Google AdMob may collect an advertising identifier and similar ad data under Google’s policies. Paid plans turn ads off while the plan is active."
      },
      {
        "title": "Purchases",
        "body": "On iPhone and iPad, Apple In-App Purchase processes the payment. On Android, Google Play processes the payment. We receive a transaction id, product id, and purchase token so we can turn on your plan. We do not receive your full card number. Store receipts are kept with your user id, the plan name, the amount shown at checkout, and the start and end of the access period."
      },
      {
        "title": "How we use information",
        "body": "We use information to create your account, confirm you are 18 or older, show characters and chats, remember blocked characters and reports, provide plans you buy, send notifications you allow, answer support tickets, keep the app secure, and meet Apple App Store and Google Play requirements. We use it for this entertainment service. We do not sell your personal information."
      },
      {
        "title": "When we share information",
        "body": "We share data with service providers that run the app: Google Firebase, Google Sign-In, Sign in with Apple, Google AdMob on the free experience, Apple for iOS purchases, and Google Play for Android purchases. We share information if the law requires it, or to investigate a safety report such as child exploitation. We do not give chat content to advertisers as a product they can buy."
      },
      {
        "title": "How long we keep it",
        "body": "Account and chat data stay while your account is active so you can return to your conversations. Report and support tickets stay so you and our team can see their status. Purchase records stay for as long as we need them for accounting, fraud checks, and store disputes. If you delete your account from Profile, we delete your user profile and authentication account. Some purchase or safety records may remain where we must keep them for legal or store reasons."
      },
      {
        "title": "Your choices",
        "body": "You can edit your name, change language, sign out, and delete your account in the app. You can block or unblock characters. You can refuse notifications in system settings. You can limit ad tracking in iOS and Android settings. Sign in with Apple lets you hide your email. You can email nexora.ai1510@gmail.com to ask about the data we hold."
      },
      {
        "title": "Store privacy rules",
        "body": "This policy is the privacy policy linked from the app, which Apple and Google require before an account is created and before data is collected. We ask you to open and accept it during setup, and it stays available from the Profile tab. We request only the data described here. Sign in with Apple and Google Sign-In are used to authenticate you, not to post to those accounts."
      },
      {
        "title": "Security and international processing",
        "body": "Firebase stores data on Google cloud infrastructure, which may be outside your country. We rely on their security controls and on access rules in our database. No method of storage is perfectly secure. Use a device only you control, and do not share sign-in access."
      },
      {
        "title": "Your Consent",
        "body": "By using the Application, you are consenting to the processing of your information as set forth in this Privacy Policy now and as amended by us. If you do not agree, do not use Nexora and delete your account."
      },
      {
        "title": "Changes",
        "body": "If this policy changes, we update the date at the top and show the new text in the app. If you keep using Nexora, the new policy applies. If you disagree, delete your account and stop using the app."
      },
      {
        "title": "Using Nexora on the web",
        "body": "When you use the website, the same information described above is stored for your account. Payments on the web are processed by Razorpay. We receive an order id, a payment id and the amount so we can turn on your plan, and we do not receive your full card number. The website keeps a small amount of data in your browser, such as a device id used for the free message allowance, your chat list cache, and your last discover view."
      },
      {
        "title": "Contact",
        "body": "Email: nexora.ai1510@gmail.com\nIn the app: Profile, then Contact Support."
      }
    ],
    "slug": "privacy"
  },
};
