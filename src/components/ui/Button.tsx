import "./Button.css"
interface Message {
    message : string
    className ?: string 
}
export const Button = ({message, className}:Message)=>{
    return(
        <button className={className}>{message}</button>
    )
}