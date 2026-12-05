export enum MailMessageContentText {
  EMAIL = "Your Email OTP for F1 Helpdesk is: {{OTP}}. It is valid for {{DURATION}} minutes.",
  SMS = "Your OTP for F1 Helpdesk is: {{OTP}}. It is valid for {{DURATION}} minutes. ",
}

export enum MailMessageContentHtml {
  EMAIL = "<p>Your Email OTP for F1 Helpdesk is: <strong>{{OTP}}</strong>. It is valid for <strong>{{DURATION}}</strong> minutes.</p>",
  SMS = "<p>Your OTP for F1 Helpdesk is: <strong>{{OTP}}</strong>. It is valid for <strong>{{DURATION}}</strong> minutes.</p>",
}

export enum MailSubjectContent {
  EMAIL = "F1 Helpdesk OTP Verification",
}
