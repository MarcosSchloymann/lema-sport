function Icon({ name }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true };
  if (name === "whatsapp") {
    return (
      <svg {...common}>
        <path d="M20.5 3.5A11 11 0 0 0 2.1 17.3L1 23l5.9-1.1A11 11 0 1 0 20.5 3.5zm-8.5 17a9.1 9.1 0 0 1-4.6-1.3l-.33-.2-3.5.66.67-3.4-.22-.35A9.1 9.1 0 1 1 12 20.5zm5.3-6.8c-.3-.15-1.76-.87-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47a8.9 8.9 0 0 1-1.65-2.05c-.17-.3 0-.46.13-.6.13-.14.3-.35.44-.53.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.12 3.24 5.14 4.54.72.31 1.28.5 1.72.64.72.23 1.38.2 1.9.12.58-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z" />
      </svg>
    );
  }
  if (name === "instagram") {
    return (
      <svg {...common}>
        <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7zm11.2 1.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4zM12 7.2A4.8 4.8 0 1 1 12 16.8 4.8 4.8 0 0 1 12 7.2zm0 2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z" />
      </svg>
    );
  }
  if (name === "facebook") {
    return (
      <svg {...common}>
        <path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
        <path d="M14.5 3.2c.9 1 1.5 2.3 1.6 3.7-1.4-.07-2.8-.55-3.9-1.4v8.1c0 2.8-2.3 5.1-5.1 5.1S1.9 16.4 1.9 13.6c0-2.6 2-4.8 4.6-5.08v2.56c-1.2.24-2.1 1.3-2.1 2.52 0 1.44 1.17 2.6 2.6 2.6s2.6-1.16 2.6-2.6V2h2.4c.14.9.5 1.75 1.1 2.47.9.12 1.8-.05 2.5-.27zM19.3 8.1c-1.7 0-3.3.55-4.6 1.5v2.3a7.3 7.3 0 0 1 4.6-1.6v6.4c0 .9-.2 1.8-.6 2.6 1.7-1 2.8-2.8 2.8-4.9V8.1h-2.2z" />
    </svg>
  );
}

export default function SocialLinks({ settings, className }) {
  const links = [
    { href: settings?.whatsapp, name: "whatsapp", title: "WhatsApp" },
    { href: settings?.instagram, name: "instagram", title: "Instagram" },
    { href: settings?.facebook, name: "facebook", title: "Facebook" },
    { href: settings?.tiktok, name: "tiktok", title: "TikTok" },
  ].filter((l) => l.href);
  return (
    <nav className={className} aria-label="Redes">
      {links.map((l) => (
        <a key={l.name} href={l.href} target="_blank" rel="noreferrer" title={l.title} aria-label={l.title}>
          <Icon name={l.name} />
        </a>
      ))}
    </nav>
  );
}
