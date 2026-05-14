import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Utensils, Heart, Award, Users } from "lucide-react";
import SEO from "@/components/SEO";

const About = () => {
  const values = [
    {
      icon: Heart,
      title: "Passion for Food",
      description: "We're passionate about delivering authentic, delicious kotas that capture the heart of street food culture."
    },
    {
      icon: Award,
      title: "Quality First",
      description: "We use only the freshest ingredients and maintain the highest standards in food preparation and delivery."
    },
    {
      icon: Users,
      title: "Community Focus",
      description: "We're committed to serving our community and creating jobs while delivering exceptional food experiences."
    },
    {
      icon: Utensils,
      title: "Traditional Recipes",
      description: "Our recipes are rooted in authentic street food traditions, perfected over years of experience."
    }
  ];

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <SEO
        title="About Kota Kings — Authentic Township Street Food"
        description="Learn about Kota Kings, our mission to bring authentic South African kotas and township street food to every doorstep."
        path="/about"
      />
      <h1 className="text-4xl font-bold mb-2">About Kota Kings</h1>
      <p className="text-muted-foreground mb-8">Bringing authentic street food to your doorstep</p>

      <ScrollArea className="h-[calc(100vh-200px)]">
        <div className="space-y-6 pr-4">
          <Card>
            <CardHeader>
              <CardTitle>Our Story</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-muted-foreground">
                Kota Kings was born from a passion for authentic street food and a desire to bring 
                the beloved kota sandwich to food lovers everywhere. What started as a small food 
                stand has grown into a thriving business dedicated to delivering the best kotas in town.
              </p>
              <p className="text-muted-foreground">
                Our journey began with a simple mission: to create the perfect kota that captures 
                the essence of street food culture while maintaining the highest quality standards. 
                Today, we continue that mission by combining traditional recipes with modern convenience.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Our Mission</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                To deliver exceptional food experiences by combining authentic flavors, quality 
                ingredients, and outstanding service. We strive to be more than just a food delivery 
                service – we're building a community of food lovers who appreciate great taste and 
                genuine hospitality.
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-primary" />
                      {value.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground text-sm">
                      {value.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>What Makes Us Different</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-3">
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Fresh ingredients sourced daily from trusted suppliers
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Authentic recipes passed down through generations
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Fast and reliable delivery to bring hot food to your door
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Commitment to hygiene and food safety standards
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Passionate team dedicated to customer satisfaction
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span className="text-muted-foreground">
                    Convenient cash-on-delivery payment for your peace of mind
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Join Our Journey</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Whether you're a longtime fan or trying us for the first time, we're thrilled to 
                have you as part of the Kota Kings family. Every order helps us continue our mission 
                of bringing joy through great food, and we're grateful for your support.
              </p>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
};

export default About;
