// src/pages/public/Login/login.tsx
import { LogoTipo } from "../../../components/forms/Logo";
import { LoginForm } from "../../../components/forms/LoginForm";
import "../../../App.css"; // ou o teu ficheiro de CSS correspondente

export const LoginPage = () => {
  return (
    <div className="login-container">
      {/* LADO ESQUERDO: Imagem e Texto */}
      <div className="left-section">
        <div className="overlay-content">
          <h1>Bem-vindo à Wawa</h1>
          <p>Gerencie o seu negócio de forma rápida, simples e eficiente.</p>
        </div>
      </div>

      {/* LADO DIREITO: Logo e Formulário */}
      <div className="right-section">
        <div className="form-wrapper">
          <LogoTipo />
          <LoginForm />
        </div>
      </div>
    </div>
  );
};