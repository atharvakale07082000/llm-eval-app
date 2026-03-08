import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata = {
  title: 'LLM Eval — Dynamic Evaluation Dashboard',
  description: 'Comprehensive real-time performance intelligence for Large Language Models. Monitor quality, safety, cost, and latency across all your LLM applications.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app-layout">
          <Sidebar />
          <main className="main-content">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
