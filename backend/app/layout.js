export const metadata = {
  title: 'Morrow API — Editorial Commerce Backend',
  description: 'Next.js App Router REST API for Morrow Editorial Commerce',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#fbf9f4', color: '#121212', margin: 0, padding: '40px' }}>
        {children}
      </body>
    </html>
  );
}
