/* Connects to Supabase when public/config.js provides keys; otherwise the site shows its built-in default content. */
(function(){var c=window.QP_CONFIG||{};
 if(c.url&&c.anonKey&&window.supabase){window.QP_DB=window.supabase.createClient(c.url,c.anonKey);
  window.QP_MEDIA=function(p){return c.url.replace(/\/$/,'')+'/storage/v1/object/public/media/'+p.split('/').map(encodeURIComponent).join('/')}}
 else{window.QP_DB=null;window.QP_MEDIA=function(p){return p}}})();
