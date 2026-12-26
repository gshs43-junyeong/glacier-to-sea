# 루비에 딸린 socket 만 쓴다 (webrick 은 루비 3.0 부터 빠졌다)
require 'socket'
T={'html'=>'text/html; charset=utf-8','js'=>'text/javascript','json'=>'application/json','webp'=>'image/webp','png'=>'image/png','jpg'=>'image/jpeg','svg'=>'image/svg+xml','webmanifest'=>'application/manifest+json'}
root=File.realpath(ARGV[1]);s=TCPServer.new('127.0.0.1',ARGV[0].to_i)
loop{Thread.new(s.accept){|c|begin
  l=c.gets.to_s;nil while (h=c.gets)&&h!="\r\n"
  p=l.split(' ')[1].to_s.split('?')[0].to_s.gsub(/%(\h\h)/){[$1].pack('H2')}.force_encoding('UTF-8');p+='index.html' if p.end_with?('/')
  f=File.expand_path('.'+p,root)
  if f.start_with?(root+'/')&&File.file?(f)
    c.write "HTTP/1.1 200 OK\r\nContent-Type: #{T[File.extname(f)[1..-1]]||'application/octet-stream'}\r\nContent-Length: #{File.size(f)}\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n"
    File.open(f,'rb'){|i|IO.copy_stream(i,c)} unless l.start_with?('HEAD')
  else c.write "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n" end
rescue StandardError
ensure c.close end}}
