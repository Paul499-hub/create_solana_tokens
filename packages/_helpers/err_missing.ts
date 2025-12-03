export default function err_missing(g_msg:string, g_o_dict:any):never {
    g_o_dict.state='failed'
    g_o_dict.err_msg=g_msg
    console.log(JSON.stringify(g_o_dict));
    process.exit(0);
}