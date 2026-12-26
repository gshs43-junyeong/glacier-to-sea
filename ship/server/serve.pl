# 펄에 딸린 모듈만 쓴다. 연결마다 자식 하나가 답한다
use strict;use IO::Socket::INET;$SIG{CHLD}='IGNORE';$SIG{PIPE}='IGNORE';
my($port,$root)=@ARGV;my %T=(html=>'text/html; charset=utf-8',js=>'text/javascript',json=>'application/json',webp=>'image/webp',png=>'image/png',jpg=>'image/jpeg',svg=>'image/svg+xml',webmanifest=>'application/manifest+json');
my $s=IO::Socket::INET->new(LocalAddr=>'127.0.0.1',LocalPort=>$port,Listen=>64,ReuseAddr=>1,Proto=>'tcp') or die "Cannot open the port: $!\n";
while(1){my $c=$s->accept or next;my $pid=fork;if($pid){close $c;next}
 my $l=<$c>//'';while(my $h=<$c>){last if $h=~/^\r?\n$/}
 my(undef,$p)=split ' ',$l;$p//='/';$p=~s/\?.*//;$p=~s/%([0-9a-fA-F]{2})/chr hex $1/ge;$p.='index.html' if $p=~m{/$};my $f="$root$p";
 if($p!~m{(^|/)\.\.(/|$)} && -f $f && open(my $i,'<:raw',$f)){my($e)=$f=~/\.(\w+)$/;binmode $c;
  print $c "HTTP/1.1 200 OK\r\nContent-Type: ".($T{$e//''}//'application/octet-stream')."\r\nContent-Length: ".(-s $f)."\r\nCache-Control: no-cache\r\nConnection: close\r\n\r\n";
  my $b;while(read $i,$b,262144){print $c $b}}
 else{print $c "HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"}
 close $c;exit}
