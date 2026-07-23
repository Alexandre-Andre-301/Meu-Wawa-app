interface Prop  {
    tipo : string
    placeholder ?: string
    className ?: string
}

export const FormInput = ({tipo , placeholder, className}:Prop)=>{
    return(
        <input 
         type={tipo} 
         placeholder={placeholder}
        className={className} />
    )
}