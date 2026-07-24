import logoImg from "../../assets/logoWawa.png";
import "../../App.css";

export const LogoTipo = () => {
  return (
    <div className="logo-container">
      <img src={logoImg} alt="Wawa Logotipo" className="logotipo" />
    </div>
  );
};