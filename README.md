# Crisp AI Interview Assistant 🤖

An intelligent interview assistant powered by AI to help both interviewers and candidates streamline the technical interview process.

## 🌟 Features

### For Candidates (Interviewee)
- **Resume Analysis**: Upload your resume in PDF format for AI-powered parsing and analysis
- **Personalized Questions**: Get questions tailored to your experience level and skills
- **Real-time Feedback**: Receive instant feedback on your answers
- **Progress Tracking**: Monitor your interview progress and performance

### For Interviewers
- **Smart Question Generation**: AI-assisted generation of relevant technical questions
- **Candidate Management**: Track and manage multiple candidates
- **Performance Analytics**: Get detailed insights into candidate performance
- **Interview History**: Access complete interview records and evaluations

## 🛠️ Technology Stack

- **Frontend**:
  - React 18 (with Hooks)
  - Vite for blazing fast development
  - Tailwind CSS for styling
  - Lucide React for icons
  - Radix UI for accessible components

- **State Management**:
  - Redux Toolkit for global state
  - Redux Persist for state persistence

- **AI Integration**:
  - Google's Gemini AI API for intelligent interactions
  - PDF.js for resume parsing

- **Router**:
  - React Router v7 for navigation

## 🚀 Getting Started

### Prerequisites
- Node.js 18.0.0 or higher
- npm 9.0.0 or higher

### Installation

1. Clone the repository:
\`\`\`bash
git clone https://github.com/yourusername/AI-Powered-Interview-Assistant-Crisp-.git
cd crisp-interview-assistant
\`\`\`

2. Install dependencies:
\`\`\`bash
npm install
\`\`\`

3. Create a .env file in the root directory and add your Gemini AI API key:
\`\`\`
VITE_GEMINI_API_KEY=your_api_key_here
\`\`\`

4. Start the development server:
\`\`\`bash
npm run dev
\`\`\`

## 🎯 Project Structure

\`\`\`
crisp-interview-assistant/
├── src/
│   ├── app/                 # Application setup
│   ├── components/         
│   │   ├── ui/             # Reusable UI components
│   │   └── lib/            # Utility components
│   ├── features/           # Feature-specific components and logic
│   ├── pages/              # Page components
│   └── styles/             # Global styles
├── public/                 # Static assets
└── index.html             
\`\`\`

## 🔑 Key Features Implementation

### Resume Processing
- Uses PDF.js for reliable PDF parsing
- Implements AI-powered information extraction
- Supports multiple resume formats

### Interview Flow
1. Candidate uploads resume
2. AI analyzes experience and skills
3. Generates personalized interview questions
4. Provides real-time feedback on answers
5. Creates comprehensive interview summary

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: \`git checkout -b feature/NewFeature\`
3. Commit your changes: \`git commit -m 'Add NewFeature'\`
4. Push to the branch: \`git push origin feature/NewFeature\`
5. Open a Pull Request

## 📜 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- [Radix UI](https://www.radix-ui.com/) for accessible component primitives
- [Tailwind CSS](https://tailwindcss.com/) for utility-first CSS framework
- [Google Gemini AI](https://deepmind.google/technologies/gemini/) for AI capabilities
- [PDF.js](https://mozilla.github.io/pdf.js/) for PDF handling

## 🔮 Future Enhancements

- [ ] Support for multiple interview formats
- [ ] Video interview capabilities
- [ ] Advanced analytics dashboard
- [ ] Custom question templates
- [ ] Integration with ATS systems
- [ ] Multi-language support

## 📞 Support

For support, email support@crispinterview.com or raise an issue in the repository.

---

Made with ❤️ by Your Team Name

## React Compiler

The React Compiler is not enabled on this template. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
